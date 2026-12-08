# Style: Isometric Pop-Up Risograph Lab

## 1. Medium & Render Pipeline
- **Medium:** Hybrid 2.5D — Three.js WebGL2 (`OrthographicCamera` isometric & shallow elevation cutaway framing) layered beneath a transparent `1280x720` Canvas 2D editorial vector overlay.
- **Render Passes:** WebGL2 MSAA (`antialias: true`, `SRGBColorSpace`, `ACESFilmicToneMapping`, exposure `1.06`) with tight `2048x2048` `PCFSoftShadowMap` directional key shadow, procedural contact-shadow gradients, crisp ink silhouette edges (`EdgesGeometry` / dark stroke trims), followed by a crisp 2D Canvas overlay for force vectors, metric readouts, diagrams, titles, and subtitles.
- **Resolution & Frame Rate:** `1280x720 @ 24fps` (`deviceScaleFactor: 1`).
- **Visual Craft Standard:** High-craft tactile educational diorama resembling an architectural pop-up book printed in modern risograph inks on heavyweight uncoated cotton cardstock (`350 gsm`), paired with precision brushed-metal and acrylic scientific apparatus. Every piece shows deliberate material grain, crisp beveled folds, grounded contact shadows, and restrained editorial annotations.

## 2. Color System
| Role | Hex | Usage & Coverage |
| :--- | :--- | :--- |
| Primary Background / Drafting Mat | `#EFE8DA` / `#DDD3BE` | Warm drafting table perimeter transitioning subtly toward warm ivory book spread `#F7F2E7` (~45% frame coverage) |
| Shadow / Dark Ink Anchor | `#162533` | Book hardcover, risograph edge strokes, primary typography, deep contact shadows |
| Midtone / Structure (Forged Metal) | `#3A4E63` / `#556E87` | Solid metal blocks, structural ribs, cutaway frames, brushed machined hardware |
| Fluid / Transmissive Medium | `#1B8CA6` / `#5BC6D8` | Cross-section liquid volume, meniscus highlights, ripples, upward equilibrium vectors |
| Focal Accent / Counter-Force | `#E25A3B` | Downward load vectors, critical safety marks, primary accent cargo & callout pins |
| Mechanical Brass / Highlight | `#D99B26` | Cranes, hinges, measurement scales, fold-seam illumination, metallic trim |
| Air Cavity / Safe Indicator | `#FFF9EC` / `#2FA88A` | Enclosed light air pockets, bubbles, equilibrium/safe status badges |
| Typography / Caption | `#162533` on `#FAF6EE` (92% opacity) | High-contrast dark ink on warm paper pill cards and book margins (`>= 10:1` contrast ratio) |

## 3. Surface, Material & Form Language
- **Geometry / Line Grammar:** True-to-paper folded planes (`thickness >= 0.04` units) with micro-beveled edges (`RoundedBoxGeometry` / extruded bevels) and subtle dark-ink creases (`#162533`, opacity `0.28–0.45`) tracing architectural folds and structural seams. All hinged elements rotate cleanly around real edge pivots with zero floating gaps.
- **Surface Finish & Texture:** Seeded procedural 512–1024px offscreen `<canvas>` textures generated once at init:
  - *Uncoated Cardstock:* Fine cotton fibers, subtle warm tooth roughness (`0.84–0.92`), soft risograph halftone tint along shaded folds.
  - *Brushed Dark Metal:* Directional micro-scratches, weld seams, rivet dots, paired roughness (`0.42–0.58`) and bump maps (`metalness: 0.55`).
  - *Machined Brass:* Satin warm metallic finish (`roughness: 0.34`, `metalness: 0.72`).
  - *Cutaway Acrylic & Liquid:* Thin translucent acrylic walls with crisp edge bevels + layered liquid shader/material featuring animated surface wave crests, bright meniscus rim, internal depth gradient, and crisp graduated tick markings.
- **Scale & Detail Density:** Balanced 3-tier hierarchy — bold readable isometric silhouettes (Macro), recessed panels, fold tabs, structural ribs, graduated ruler scales, pulleys & rivets (Mid), and micro paper tooth, waterline foam meniscus, rising bubbles, and crisp monospaced numeric callouts (Micro).

## 4. Lighting, Value & Atmosphere
- **Key / Fill / Rim Setup:**
  - Warm daylight tabletop key (`#FFF4DE`, intensity `2.2`, elevated front-left 3/4 isometric angle casting soft `2048px` shadows with `bias = -0.0004`, `normalBias = 0.02`).
  - Cool studio sky hemisphere fill (`#CFE6F5` sky / `#C9B99B` warm desk bounce, intensity `0.95`) so shaded faces stay luminous and colorful instead of muddy black.
  - Subtle cool-cyan back-right rim light (`#A7E4F0`, intensity `0.65`) separating dark metallic hero objects from the warm book backdrop.
- **Depth & Atmosphere:** Clean sunlit studio drafting table without muddy fog; depth separation achieved via figure-ground value contrast (deep `#162533` / `#3A4E63` heroes against bright `#F7F2E7` paper planes), translucent water tint, and layered pop-up planes.
- **Post-FX Restraint:** Zero heavy bloom or per-frame animated film noise (keeps H.264 clean and typography razor-sharp); subtle static paper-tooth vignette baked once into the drafting backdrop.

## 5. Camera & Composition Grammar
- **Lens / Framing Set:** Isometric orthographic views (`zoom` range `0.85x–2.35x`) transitioning smoothly between wide tabletop establishing shots, crisp front-elevation cutaway cross-sections (`0°` parallax for scientific clarity), 3/4 hero arcs, and tight technical macro inserts.
- **Motion Feel:** Tactile mechanical weight — crisp anticipation (`0.15–0.25s`), critically damped spring overshoot on pop-up folds and floating bodies (`dampedSpring`), eased cubic/quartic camera glides (`easeInOutCubic` / `easeInOutQuart`), and medium-native transitions (page unfold, cross-section slice reveal, vertical crane track).

## 6. Typography & Subtitles
- **Fonts (Self-Hosted in `assets/fonts/`):**
  - Display: `Fraunces` (700/900) — authoritative editorial book headings & stamp marks.
  - Body & Subtitles: `Plus Jakarta Sans` (400/600/700) — clean humanist sans for labels and captions.
  - Numeric Metrics: `JetBrains Mono` (500/700, tabular figures) — stable real-time counters and scale markings.
- **Title & Caption Layout:** Titles sit cleanly in editorial book margins or balanced top-left/center cards with `>= 48px` safe margins and subtle hairline rules. Subtitles anchor at bottom-center (`y = 664px`, max width `880px`) inside a soft rounded warm-cream paper pill (`rgba(250, 246, 238, 0.92)` with `1.5px` `#162533` hairline border and soft drop shadow) so captions never obscure primary tank mechanics.

## 7. Acoustic Aesthetic
- **Spatial Character:** Warm, intimate tabletop studio acoustics (`room(size=0.32, mix=0.18, damp=0.58)`) blending tactile paper/wood proximity with resonant underwater fluid cavities and clean metallic mechanics.
- **Sonic Palette:** Hybrid blend of genuine CC0 recordings (heavy water plunge, underwater bubble streams, thick paper fold rustle, metal clanks, gentle distant studio/harbor air) layered with physically modeled Python DSP (cardstock pop-up thump, crane ratchet pulses, harmonic metallic fold sequence, brass balance chime, hydraulic seal lock, understated diagram ticks), smoothly ducked beneath warm, dry studio narration.
