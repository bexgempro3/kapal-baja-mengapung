// Transparent 1280x720 Canvas 2D editorial vector overlay:
// World-projected force vectors (W vs Fa), telemetry cards, S1 title, S4 origami expansion bar,
// S6 density bar chart, S7 Plimsoll leader, S8 watertight bulkhead comparison inset,
// S9 embossed closing stamp, and VTT-synced Bahasa Indonesia subtitles.

import * as THREE from "three";
import { LAYOUT, PALETTE, clamp, easeOutBack, easeOutCubic, lerp, remap, smoothstep } from "./palette.js";

const W = 1280;
const H = 720;

export function parseVtt(text) {
  const blocks = String(text || "").replace(/\r\n/g, "\n").split(/\n{2,}/);
  const cues = [];
  const timeRe = /(\d{2}):(\d{2}):(\d{2}\.\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}\.\d{3})/;
  for (const b of blocks) {
    const lines = b.trim().split("\n");
    const idx = lines.findIndex((l) => timeRe.test(l));
    if (idx < 0) continue;
    const m = lines[idx].match(timeRe);
    const start = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    const end = Number(m[4]) * 3600 + Number(m[5]) * 60 + Number(m[6]);
    const cueText = lines.slice(idx + 1).join(" ").trim();
    if (cueText) cues.push({ start, end, text: cueText });
  }
  return cues;
}

function roundRect(ctx, x, y, w, h, r = 10) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPaperCard(ctx, x, y, w, h, { accentColor = null, radius = 12, alpha = 1.0 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft editorial drop shadow
  ctx.fillStyle = "rgba(22, 37, 51, 0.14)";
  roundRect(ctx, x + 4, y + 6, w, h, radius);
  ctx.fill();

  // Warm paper fill
  ctx.fillStyle = "rgba(250, 246, 238, 0.94)";
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();

  // Crisp ink border
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (accentColor) {
    ctx.fillStyle = accentColor;
    roundRect(ctx, x, y, 6, h, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawForceArrow(ctx, x, y, dy, color, title, metric, side = 1, alpha = 1.0) {
  if (alpha <= 0.01 || Math.abs(dy) < 6) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const dir = Math.sign(dy);
  const endY = y + dy;
  const shaftEndY = endY - dir * 16;

  // Cream halo outline for guaranteed separation over water & steel
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(250, 246, 238, 0.92)";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, shaftEndY);
  ctx.stroke();

  // Main vector shaft
  ctx.strokeStyle = color;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, shaftEndY);
  ctx.stroke();

  // Arrowhead
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.paperWarm;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, endY + dir * 3);
  ctx.lineTo(x - 13, shaftEndY - dir * 2);
  ctx.lineTo(x + 13, shaftEndY - dir * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Origin dot
  ctx.fillStyle = PALETTE.paperWarm;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Label pill anchored neatly beside arrow midpoint
  const midY = clamp((y + endY) * 0.5, 92, 575);
  const pillW = 148;
  const pillH = 44;
  const pillX = side > 0 ? x + 22 : x - 22 - pillW;
  const pillY = midY - pillH * 0.5;

  drawPaperCard(ctx, pillX, pillY, pillW, pillH, { accentColor: color, radius: 8, alpha });
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, pillX + 14, pillY + 17);

  ctx.fillStyle = color;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText(metric, pillX + 14, pillY + 35);
  ctx.restore();
}

export function createOverlay(canvas, cues = []) {
  const ctx = canvas.getContext("2d");
  const scratch = new THREE.Vector3();

  function project(x, y, z, camera) {
    scratch.set(x, y, z).project(camera);
    return {
      x: (scratch.x * 0.5 + 0.5) * W,
      y: (-scratch.y * 0.5 + 0.5) * H,
    };
  }

  function renderAssetBadge(assetName, viewName) {
    ctx.clearRect(0, 0, W, H);
    drawPaperCard(ctx, 36, 28, 360, 56, { accentColor: PALETTE.brass, radius: 10 });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText("ASSET QA · NEUTRAL STUDIO LIGHT", 54, 49);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${assetName}  —  ${viewName.toUpperCase()}`, 54, 72);
  }

  function render(st, camera) {
    ctx.clearRect(0, 0, W, H);
    const { t } = st;

    // -----------------------------------------------------------------------
    // 1. S1 TITLE CARD (top-left editorial margin, 1.1s -> 11.8s)
    // -----------------------------------------------------------------------
    const titleAlpha = smoothstep(1.0, 1.8, t) * (1 - smoothstep(11.0, 12.1, t));
    if (titleAlpha > 0.01) {
      const slideY = lerp(-18, 0, easeOutCubic(remap(t, 1.0, 1.9)));
      ctx.save();
      ctx.translate(0, slideY);
      drawPaperCard(ctx, 36, 28, 448, 114, { accentColor: PALETTE.coral, radius: 12, alpha: titleAlpha });
      ctx.globalAlpha = titleAlpha;

      ctx.fillStyle = PALETTE.waterDeep;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("EKSPERIMEN FISIKA 2.5D  ·  PRINSIP ARCHIMEDES", 56, 52);

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '900 26px "Fraunces", serif';
      ctx.fillText("Kenapa Kapal Baja Raksasa", 56, 88);
      ctx.fillText("Bisa Mengapung?", 56, 120);
      ctx.restore();
    }

    // S1 Mini Bolt Callout over test tube (5.2s -> 7.6s)
    const boltAlpha = smoothstep(5.1, 5.5, t) * (1 - smoothstep(7.2, 7.8, t));
    if (boltAlpha > 0.01) {
      const bp = project(-6.9, 2.25, 2.95, camera);
      const bx = clamp(bp.x - 84, 38, 360);
      const by = clamp(bp.y - 76, 178, 480);
      drawPaperCard(ctx, bx, by, 186, 48, { accentColor: PALETTE.steelDark, radius: 8, alpha: boltAlpha });
      ctx.save();
      ctx.globalAlpha = boltAlpha;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Baut Baja Padat", bx + 14, by + 20);
      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 12.5px "JetBrains Mono", monospace';
      ctx.fillText("7,85 g/cm³ · Tenggelam", bx + 14, by + 38);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 2. LIVE PHYSICS TELEMETRY CARD (top-right safe margin, S2–S5 & S7)
    // -----------------------------------------------------------------------
    const telAlpha =
      smoothstep(12.8, 13.6, t) * (1 - smoothstep(58.6, 59.3, t)) +
      smoothstep(68.2, 68.8, t) * (1 - smoothstep(78.2, 78.8, t));
    if (telAlpha > 0.01) {
      const cardX = 956;
      const cardY = 34;
      const cardW = 280;
      const cardH = 148;
      const isOrigami = t >= 35.0 && t <= 47.6;
      const isBalanced = t >= 53.8 && t <= 59.3;
      const accent = isOrigami ? PALETTE.brass : isBalanced ? PALETTE.mint : PALETTE.waterBody;

      drawPaperCard(ctx, cardX, cardY, cardW, cardH, { accentColor: accent, radius: 12, alpha: telAlpha });
      ctx.save();
      ctx.globalAlpha = telAlpha;

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(isOrigami ? "DATA TRANSFORMASI BAJA" : "DATA TANGKI EKSPERIMEN", cardX + 18, cardY + 24);

      // Divider
      ctx.strokeStyle = "rgba(22, 37, 51, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cardX + 18, cardY + 34);
      ctx.lineTo(cardX + cardW - 18, cardY + 34);
      ctx.stroke();

      const rows = [
        {
          label: "Massa Baja/Kapal",
          val: `${st.shipMassTons.toFixed(1).replace(".", ",")} ton`,
          col: isOrigami ? PALETTE.brass : PALETTE.ink,
        },
        {
          label: "Volume Total",
          val: `${st.enclosedVolumeM3.toFixed(1).replace(".", ",")} m³`,
          col: isOrigami ? PALETTE.mint : PALETTE.ink,
        },
        {
          label: "Air Dipindahkan",
          val: `${st.displacedTons.toFixed(1).replace(".", ",")} ton`,
          col: st.displacedTons >= st.shipMassTons - 0.15 && st.displacedTons > 1 ? PALETTE.mint : PALETTE.waterDeep,
        },
      ];

      rows.forEach((r, idx) => {
        const ry = cardY + 62 + idx * 32;
        ctx.fillStyle = PALETTE.inkSoft;
        ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(r.label, cardX + 18, ry);

        ctx.fillStyle = r.col;
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.textAlign = "right";
        ctx.fillText(r.val, cardX + cardW - 18, ry);
        ctx.textAlign = "left";
      });
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 3. S4 SIGNATURE SHOT CALLOUT (top-left, 38.5s -> 47.4s)
    // -----------------------------------------------------------------------
    const oriAlpha = smoothstep(38.4, 39.0, t) * (1 - smoothstep(46.8, 47.6, t));
    if (oriAlpha > 0.01) {
      drawPaperCard(ctx, 44, 34, 372, 114, { accentColor: PALETTE.brass, radius: 12, alpha: oriAlpha });
      ctx.save();
      ctx.globalAlpha = oriAlpha;
      ctx.fillStyle = PALETTE.brass;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("MASSA TETAP 10,0 TON  ·  BENTUK BERUBAH", 64, 58);

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Volume Rongga Udara Membesar", 64, 83);

      // Animated progress bar showing volume expansion 1.3 -> 22.0 m³
      const barX = 64;
      const barY = 98;
      const barW = 328;
      const barH = 16;
      ctx.fillStyle = "rgba(22, 37, 51, 0.10)";
      roundRect(ctx, barX, barY, barW, barH, 6);
      ctx.fill();

      const fillW = Math.max(18, barW * lerp(0.06, 1.0, st.origamiMorph));
      ctx.fillStyle = PALETTE.waterBody;
      roundRect(ctx, barX, barY, fillW, barH, 6);
      ctx.fill();

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText("1,3 m³", barX, barY + 32);
      ctx.textAlign = "right";
      ctx.fillStyle = PALETTE.mint;
      ctx.fillText(`${st.enclosedVolumeM3.toFixed(1).replace(".", ",")} m³`, barX + barW, barY + 32);
      ctx.textAlign = "left";
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 4. WORLD-PROJECTED FORCE VECTORS (W Coral Down vs Fa Cyan Up!)
    // -----------------------------------------------------------------------
    if (st.showForces > 0.02) {
      const center = project(st.heroX, st.heroY, LAYOUT.TANK_Z + 0.4, camera);
      const isBalanced = Math.abs(st.shipMassTons - st.displacedTons) < 0.35 && st.displacedTons > 5;
      // Scale arrow lengths visually (10 ton -> 110px, 16 ton -> 142px, 1.3 ton -> 26px)
      const wLen = 58 + st.shipMassTons * 5.2;
      const faLen = Math.max(24, st.displacedTons < 3 ? 28 : 58 + st.displacedTons * 5.2);

      // Slightly offset horizontally so both vectors sit side-by-side cleanly without clashing!
      const sep = st.origamiMorph > 0.5 ? 42 : 26;
      drawForceArrow(
        ctx,
        center.x - sep,
        center.y - 6,
        wLen,
        PALETTE.coral,
        "BERAT (W)",
        `${st.shipMassTons.toFixed(1).replace(".", ",")} ton`,
        -1,
        st.showForces
      );
      drawForceArrow(
        ctx,
        center.x + sep,
        center.y + 6,
        -faLen,
        isBalanced ? PALETTE.mint : PALETTE.waterBody,
        "GAYA APUNG (Fa)",
        `${st.displacedTons.toFixed(1).replace(".", ",")} ton`,
        1,
        st.showForces
      );

      // Equilibrium badge in S5 when W == Fa!
      const eqAlpha = smoothstep(54.0, 54.6, t) * (1 - smoothstep(58.8, 59.3, t));
      if (eqAlpha > 0.02) {
        const bx = clamp(center.x - 102, 240, 820);
        const by = clamp(center.y - faLen - 64, 52, 260);
        drawPaperCard(ctx, bx, by, 204, 42, { accentColor: PALETTE.mint, radius: 10, alpha: eqAlpha });
        ctx.save();
        ctx.globalAlpha = eqAlpha;
        ctx.fillStyle = PALETTE.mint;
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("W = Fa · SEIMBANG", bx + 102, by + 27);
        ctx.restore();
      }
    }

    // -----------------------------------------------------------------------
    // 5. S3 ARCHIMEDES PRINCIPLE CALLOUT CARD (top-left, 24.4s -> 34.4s)
    // -----------------------------------------------------------------------
    const archAlpha = smoothstep(24.3, 25.0, t) * (1 - smoothstep(33.7, 34.5, t));
    if (archAlpha > 0.01) {
      drawPaperCard(ctx, 44, 34, 412, 92, { accentColor: PALETTE.waterBody, radius: 12, alpha: archAlpha });
      ctx.save();
      ctx.globalAlpha = archAlpha;
      ctx.fillStyle = PALETTE.waterDeep;
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText("PRINSIP ARCHIMEDES", 64, 58);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 17px "Fraunces", serif';
      ctx.fillText("Gaya Apung = Berat Air yang Dipindahkan", 64, 86);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Balok padat cuma memindahkan 1,3 ton air (< 10 ton).", 64, 110);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 6. S6 AVERAGE DENSITY BAR CHART PANEL (top-right clear of 3D pedestal, 59.6s -> 67.9s)
    // -----------------------------------------------------------------------
    const densAlpha = smoothstep(59.6, 60.4, t) * (1 - smoothstep(67.3, 68.0, t));
    if (densAlpha > 0.01) {
      const pw = 436;
      const ph = 236;
      const px = W - pw - 38;
      const py = 32;
      drawPaperCard(ctx, px, py, pw, ph, { accentColor: PALETTE.mint, radius: 12, alpha: densAlpha });
      ctx.save();
      ctx.globalAlpha = densAlpha;

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText("PERBANDINGAN MASSA JENIS RATA-RATA", px + 20, py + 28);

      const grow = easeOutCubic(remap(t, 61.6, 65.0));
      const chartX = px + 22;
      const chartW = 376;
      // Clean piecewise visual scale so 0.45, 1.00 (water threshold), and 7.85 never collide!
      const waterX = chartX + 132;
      const steelEndW = 352;
      const hullEndW = 60;

      // Dashed water threshold line (1.00 g/cm³)
      ctx.strokeStyle = PALETTE.waterBody;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(waterX, py + 52);
      ctx.lineTo(waterX, py + 202);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PALETTE.waterDeep;
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText("Batas Air: 1,00 g/cm³", waterX + 8, py + 62);

      // Bar 1: Solid Steel 7.85 g/cm³
      const b1Y = py + 84;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Balok Baja Padat", chartX, b1Y);
      ctx.fillStyle = PALETTE.coralDark;
      ctx.font = '700 12.5px "JetBrains Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText("7,85 g/cm³ · TENGGELAM", chartX + chartW, b1Y);
      ctx.textAlign = "left";

      ctx.fillStyle = PALETTE.coral;
      roundRect(ctx, chartX, b1Y + 9, Math.max(10, steelEndW * grow), 24, 5);
      ctx.fill();

      // Bar 2: Hollow Steel Hull + Air 0.45 g/cm³
      const b2Y = py + 150;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Lambung Baja + Udara", chartX, b2Y);
      ctx.fillStyle = PALETTE.mint;
      ctx.font = '700 12.5px "JetBrains Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText("0,45 g/cm³ · MENGAPUNG", chartX + chartW, b2Y);
      ctx.textAlign = "left";

      ctx.fillStyle = PALETTE.mint;
      roundRect(ctx, chartX, b2Y + 9, Math.max(10, hullEndW * grow), 24, 5);
      ctx.fill();

      // Stamp badge at 66.2s cleanly positioned bottom-right of bar 2!
      const stampU = easeOutBack(remap(t, 66.1, 66.6), 1.6);
      if (stampU > 0.02) {
        ctx.save();
        ctx.translate(px + pw - 96, py + ph - 30);
        ctx.rotate(-0.05);
        ctx.scale(stampU, stampU);
        ctx.fillStyle = "rgba(47, 168, 138, 0.16)";
        roundRect(ctx, -76, -16, 152, 32, 6);
        ctx.fill();
        ctx.strokeStyle = PALETTE.mint;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = PALETTE.mint;
        ctx.font = '700 12.5px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("✓ LEBIH RINGAN", 0, 4);
        ctx.restore();
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 7. S7 PLIMSOLL LOAD LINE CALLOUT (top-left, 73.8s -> 78.5s)
    // -----------------------------------------------------------------------
    const plimAlpha = smoothstep(73.7, 74.3, t) * (1 - smoothstep(78.0, 78.6, t));
    if (plimAlpha > 0.01) {
      drawPaperCard(ctx, 44, 36, 396, 100, { accentColor: PALETTE.coral, radius: 12, alpha: plimAlpha });
      ctx.save();
      ctx.globalAlpha = plimAlpha;
      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText("BATAS MUATAN INTERNASIONAL", 64, 60);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '900 20px "Fraunces", serif';
      ctx.fillText("Garis Plimsoll", 64, 88);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Air di bawah garis merah = cadangan udara aman.", 64, 114);

      // Subtle dashed pointer landing cleanly on left rim of Plimsoll circle (never occluding mark!)
      const target = project(st.heroX + 0.08, st.heroY + 0.16, LAYOUT.HULL_W * 0.5, camera);
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(440, 86);
      ctx.lineTo(target.x - 18, target.y - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath();
      ctx.arc(target.x - 18, target.y - 4, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 8. S8 WATERTIGHT BULKHEADS COMPARISON INSET (top-right, 79.3s -> 88.5s)
    // -----------------------------------------------------------------------
    const bhAlpha = smoothstep(79.2, 79.9, t) * (1 - smoothstep(88.0, 88.7, t));
    if (bhAlpha > 0.01) {
      const bx = 876;
      const by = 34;
      const bw = 360;
      const bh = 186;
      drawPaperCard(ctx, bx, by, bw, bh, { accentColor: t >= 84.0 ? PALETTE.mint : PALETTE.coral, radius: 12, alpha: bhAlpha });
      ctx.save();
      ctx.globalAlpha = bhAlpha;

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("UJI KEBOCORAN LAMBUNG", bx + 18, by + 24);

      // Row 1: Without bulkheads (complete flood -> sinks)
      const floodNoBulk = easeOutCubic(remap(t, 79.6, 82.8));
      const r1x = bx + 20;
      const r1y = by + 44;
      ctx.fillStyle = PALETTE.coralDark;
      ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Tanpa Sekat — Rongga penuh air → Tenggelam", r1x, r1y);

      // Mini hull schematic (uncompartmented)
      ctx.fillStyle = PALETTE.airIvory;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.fillRect(r1x, r1y + 8, 210, 34);
      ctx.fillStyle = "rgba(27, 140, 166, 0.80)";
      ctx.fillRect(r1x, r1y + 8 + 34 * (1 - floodNoBulk), 210, 34 * floodNoBulk);
      ctx.strokeRect(r1x, r1y + 8, 210, 34);

      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText("✕ KARAM", r1x + 224, r1y + 30);

      // Row 2: With watertight bulkheads (sealed at bay 4 -> stays afloat!)
      const sealReady = smoothstep(83.6, 84.3, t);
      const r2y = by + 114;
      ctx.fillStyle = sealReady > 0.5 ? PALETTE.mint : PALETTE.ink;
      ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Dengan Sekat Kedap Air — Banjir terkunci", r1x, r2y);

      ctx.fillStyle = PALETTE.airIvory;
      ctx.fillRect(r1x, r2y + 8, 210, 34);
      // Only rightmost bay (52px) fills with turquoise water!
      const bayFlood = easeOutCubic(remap(t, 79.8, 84.0));
      ctx.fillStyle = "rgba(27, 140, 166, 0.85)";
      ctx.fillRect(r1x + 158, r2y + 8 + 34 * (1 - bayFlood * 0.9), 52, 34 * bayFlood * 0.9);
      ctx.strokeStyle = PALETTE.ink;
      ctx.strokeRect(r1x, r2y + 8, 210, 34);
      // Draw 3 vertical bulkhead dividers (last one glows brass/mint when sealed!)
      for (const [idx, dx] of [52, 105, 158].entries()) {
        ctx.strokeStyle = idx === 2 && sealReady > 0.2 ? PALETTE.brass : PALETTE.ink;
        ctx.lineWidth = idx === 2 ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(r1x + dx, r2y + 8);
        ctx.lineTo(r1x + dx, r2y + 42);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.mint;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(sealReady > 0.4 ? "✓ TERKUNCI" : "SEKAT AKTIF", r1x + 222, r2y + 30);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 9. S9 CLOSING EMBOSSED ARCHIMEDES STAMP (92.8s -> 97.5s)
    // -----------------------------------------------------------------------
    const outroAlpha = smoothstep(92.8, 93.8, t);
    if (outroAlpha > 0.01) {
      const pw = 668;
      const ph = 112;
      const px = (W - pw) * 0.5;
      const py = 54;
      const popY = lerp(-14, 0, easeOutCubic(remap(t, 92.8, 94.0)));
      ctx.save();
      ctx.translate(0, popY);
      drawPaperCard(ctx, px, py, pw, ph, { radius: 14, alpha: outroAlpha });
      ctx.globalAlpha = outroAlpha;

      // Double inner brass hairline bookplate frame
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 1.6;
      roundRect(ctx, px + 8, py + 8, pw - 16, ph - 16, 10);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.waterDeep;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText("PRINSIP ARCHIMEDES  ·  HUKUM DAYA APUNG", W * 0.5, py + 36);

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '900 28px "Fraunces", serif';
      ctx.fillText("Gaya Apung = Berat Air yang Dipindahkan", W * 0.5, py + 76);

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Bentuk berongga memperbesar volume hingga air sendiri menopang seluruh beban baja.", W * 0.5, py + 98);
      ctx.textAlign = "left";
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 10. VTT SUBTITLES (Bottom center, clean safe margin y = 666px)
    // -----------------------------------------------------------------------
    const activeCue = cues.find((c) => t >= c.start && t <= c.end);
    if (activeCue) {
      const fadeIn = smoothstep(activeCue.start, activeCue.start + 0.12, t);
      const fadeOut = 1 - smoothstep(activeCue.end - 0.14, activeCue.end, t);
      const alpha = clamp(Math.min(fadeIn, fadeOut), 0, 1);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';

      // Wrap gracefully to max 2 lines if needed
      const maxTextW = 840;
      const words = activeCue.text.split(" ");
      const lines = [];
      let cur = "";
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(test).width > maxTextW && cur) {
          lines.push(cur);
          cur = word;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);

      const lineH = 29;
      const longest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const pillW = Math.min(900, longest + 44);
      const pillH = lines.length * lineH + 20;
      const pillX = (W - pillW) * 0.5;
      const pillY = H - pillH - 22;

      drawPaperCard(ctx, pillX, pillY, pillW, pillH, { radius: 10, alpha });
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = "center";
      lines.forEach((line, i) => {
        ctx.fillText(line, W * 0.5, pillY + 30 + i * lineH);
      });
      ctx.textAlign = "left";
      ctx.restore();
    }
  }

  return { render, renderAssetBadge };
}
