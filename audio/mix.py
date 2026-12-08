#!/usr/bin/env python3
"""
Hybrid 3-stem audio mixer (Narration + CC0/DSP Foley + Living Ducked Ambience)
for "Kenapa Kapal Baja Raksasa Bisa Mengapung?" -> audio/mix.wav (48 kHz stereo).
"""

import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("scripts"))
from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    room,
    samples,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
    time_axis,
)

LEAD_IN = 0.85  # Must match --offset-sec 0.85 passed to vtt.mjs


def safe_load(path, mono=True, pitch=1.0):
    if os.path.exists(path) and os.path.getsize(path) > 1024:
        try:
            sig = load_wav(path, target_sr=SR, mono=mono, pitch=pitch)
            if sig.size > 64:
                return sig
        except Exception as exc:
            print(f"[warn] Could not load {path}: {exc}")
    return None


def synth_paper_fold(dur, rng, bright=1.0):
    n = noise(dur, rng)
    p = pink(dur, rng)
    t = time_axis(dur)
    f_curve = np.linspace(1100 * bright, 2600 * bright, len(t))
    rustle = swept_bp(p * 0.7 + n * 0.3, f_curve, bw_ratio=0.45)
    body = lp(brown(dur, rng), 240) * env_exp(dur, 0.09) * 0.45
    env = env_ar(dur, attack=0.04, release=dur * 0.65)
    return fade(norm(rustle * env * 0.8 + body), 0.008, 0.04)


def synth_splash(dur, rng, heavy=1.0):
    t = time_axis(dur)
    f_sub = np.linspace(125.0 / heavy, 38.0, len(t))
    sub = sweep(f_sub) * env_exp(dur, 0.14 * heavy) * 0.65
    spray = swept_bp(pink(dur, rng), np.linspace(2600, 520, len(t)), bw_ratio=0.55) * env_ar(dur, 0.012, dur * 0.72)
    return fade(norm(sub + spray * 0.9), 0.004, 0.08)


def synth_metal_clank(rng, pitch=1.0):
    exc = hp(noise(0.03, rng), 900) * env_exp(0.03, 0.004)
    modes = [
        (260 * pitch, 0.24, 0.9),
        (595 * pitch, 0.19, 0.75),
        (1140 * pitch, 0.14, 0.55),
        (2380 * pitch, 0.08, 0.35),
    ]
    body = modal(exc, modes, tail_sec=0.85)
    sub = sweep(np.linspace(140 * pitch, 48 * pitch, samples(0.18))) * env_exp(0.18, 0.05) * 0.55
    out = np.zeros(max(len(body), len(sub)))
    out[: len(body)] += body * 0.75
    out[: len(sub)] += sub
    return fade(norm(out), 0.002, 0.04)


def synth_crane_winch(dur, rng, direction=1.0):
    n = samples(dur)
    out = np.zeros(n)
    # Mechanical brass ratchet pulses
    step = 0.085
    t_cur = 0.02
    while t_cur < dur - 0.08:
        idx = int(t_cur * SR)
        click_exc = hp(noise(0.018, rng), 1200) * env_exp(0.018, 0.003)
        p = rng.uniform(0.95, 1.05) * (1.06 if direction > 0 else 0.92)
        click = modal(click_exc, [(720 * p, 0.028, 0.8), (1680 * p, 0.018, 0.5), (3100 * p, 0.012, 0.3)], tail_sec=0.09)
        end = min(n, idx + len(click))
        out[idx:end] += click[: end - idx] * rng.uniform(0.75, 1.0)
        t_cur += step * rng.uniform(0.92, 1.08)
    # Subtle brushed servo hum underneath
    t = time_axis(dur)
    f_hum = np.linspace(185, 225 if direction > 0 else 155, n)
    hum = lp(sweep(f_hum) * 0.22 + bp(pink(dur, rng), 260, 880) * 0.18, 1200) * env_ar(dur, 0.12, 0.20)
    return fade(norm(out * 0.7 + hum * 0.5), 0.02, 0.08)


def synth_origami_fold(rng, stage=1):
    # Metallic architectural origami fold: resonant harmonic sweep + precise mechanical click + air shift
    dur = 0.95
    base_f = {0: 293.66, 1: 349.23, 2: 440.0, 3: 523.25}.get(stage, 392.0)
    exc = bp(noise(0.05, rng), 600, 4800) * env_exp(0.05, 0.012)
    modes = [
        (base_f, 0.42, 0.85),
        (base_f * 1.5, 0.34, 0.65),
        (base_f * 2.0, 0.26, 0.50),
        (base_f * 3.01, 0.16, 0.30),
    ]
    res = modal(exc, modes, tail_sec=1.1)
    whoosh = swept_bp(pink(dur, rng), np.linspace(380, 1950 + stage * 250, samples(dur)), bw_ratio=0.38) * env_ar(dur, 0.10, 0.55)
    out = np.zeros(max(len(res), len(whoosh)))
    out[: len(res)] += norm(res) * 0.72
    out[: len(whoosh)] += norm(whoosh) * 0.48
    if stage == 3:
        # Solid final steel-hull lock impact
        lock = synth_metal_clank(rng, pitch=0.86)
        end = min(len(out), len(lock))
        out[:end] += lock[:end] * 0.78
    return fade(norm(out), 0.005, 0.08)


def synth_brass_chime(rng, root_hz=523.25, tail=1.8):
    exc = lp(noise(0.016, rng), 3200) * env_exp(0.016, 0.003)
    modes = [
        (root_hz, 0.95, 1.0),
        (root_hz * 2.0, 0.65, 0.58),
        (root_hz * 3.0, 0.42, 0.34),
        (root_hz * 4.02, 0.24, 0.18),
    ]
    sig = modal(exc, modes, tail_sec=tail)
    return fade(norm(sig), 0.002, 0.12)


def synth_ui_tick(rng, freq=960.0):
    exc = hp(noise(0.008, rng), 1100) * env_exp(0.008, 0.002)
    sig = modal(exc, [(freq, 0.022, 1.0), (freq * 2.15, 0.014, 0.48)], tail_sec=0.11)
    return fade(norm(sig), 0.001, 0.015)


def synth_bubbles(dur, rng):
    n = samples(dur)
    out = np.zeros(n)
    count = int(dur * 11)
    for _ in range(count):
        at = int(rng.uniform(0.02, max(0.05, dur - 0.12)) * SR)
        bd = rng.uniform(0.04, 0.09)
        f0 = rng.uniform(320, 780)
        t = time_axis(bd)
        blip = sweep(np.linspace(f0, f0 * rng.uniform(1.55, 2.1), len(t))) * env_ar(bd, 0.008, bd * 0.7)
        end = min(n, at + len(blip))
        out[at:end] += blip[: end - at] * rng.uniform(0.35, 0.9)
    return fade(norm(bp(out, 240, 3200)), 0.02, 0.08)


def build_event_sound(e, rng):
    etype = e["type"]
    p_var = rng.uniform(0.94, 1.06)

    if etype == "book_open":
        cc0 = safe_load("assets/sfx/paper_fold_1.wav", mono=True, pitch=0.90 * p_var)
        thump = lp(brown(0.45, rng), 180) * env_exp(0.45, 0.09)
        base = hp(cc0, 90) if cc0 is not None else synth_paper_fold(0.85, rng, 0.9)
        out = np.zeros(max(len(base), len(thump)))
        out[: len(base)] += norm(base) * 0.72
        out[: len(thump)] += norm(thump) * 0.62
        return fade(norm(out), 0.005, 0.06)

    if etype in ("popup_unfold", "stage_flip", "waves_unfold"):
        src = "assets/sfx/paper_fold_2.wav" if etype != "stage_flip" else "assets/sfx/paper_fold_1.wav"
        cc0 = safe_load(src, mono=True, pitch=p_var)
        syn = synth_paper_fold(0.85, rng, 1.05 if etype == "waves_unfold" else 0.95)
        if cc0 is not None:
            cc0 = norm(hp(cc0, 100))
            n = max(len(cc0), len(syn))
            out = np.zeros(n)
            out[: len(cc0)] += cc0 * 0.75
            out[: len(syn)] += syn * 0.40
            return fade(norm(out), 0.006, 0.06)
        return syn

    if etype == "bolt_drop":
        ping = synth_ui_tick(rng, freq=1780.0)
        plop_t = time_axis(0.14)
        plop = sweep(np.linspace(380, 920, len(plop_t))) * env_exp(0.14, 0.032)
        drip = safe_load("assets/sfx/water_drip.wav", mono=True, pitch=1.18)
        out = np.zeros(samples(0.65))
        out[: len(ping)] += ping * 0.55
        off = samples(0.12)
        out[off : off + len(plop)] += norm(plop) * 0.82
        if drip is not None:
            seg = norm(hp(drip[: samples(0.45)], 140)) * env_exp(min(len(drip), samples(0.45)), 0.14)
            out[off : off + len(seg)] += seg * 0.45
        return fade(norm(out), 0.003, 0.05)

    if etype == "crane_move":
        return synth_crane_winch(1.15, rng, direction=1.0)

    if etype == "crane_winch_up":
        return synth_crane_winch(1.90, rng, direction=1.0)

    if etype == "crane_winch_down":
        return synth_crane_winch(1.30, rng, direction=-1.0)

    if etype == "magnet_release":
        return synth_metal_clank(rng, pitch=1.42) * 0.85

    if etype == "block_splash":
        cc0 = safe_load("assets/sfx/water_plunge.wav", mono=True, pitch=0.96 * p_var)
        sub = synth_splash(1.35, rng, heavy=1.15)
        if cc0 is not None:
            cc0 = norm(hp(cc0[: samples(2.2)], 75))
            n = max(len(cc0), len(sub))
            out = np.zeros(n)
            out[: len(cc0)] += cc0 * 0.88
            out[: len(sub)] += sub * 0.52
            return fade(norm(out), 0.003, 0.12)
        return sub

    if etype == "block_thud":
        cc0 = safe_load("assets/sfx/metal_clank.wav", mono=True, pitch=0.72 * p_var)
        thud = sweep(np.linspace(98, 34, samples(0.32))) * env_exp(0.32, 0.095)
        syn = lp(synth_metal_clank(rng, pitch=0.68), 950)
        n = max(len(syn), len(thud), len(cc0) if cc0 is not None else 0)
        out = np.zeros(n)
        if cc0 is not None:
            out[: len(cc0)] += norm(lp(hp(cc0, 50), 1150)) * 0.72
        out[: len(syn)] += syn * 0.52
        out[: len(thud)] += norm(thud) * 0.88
        return fade(norm(saturate(out, 1.35)), 0.002, 0.08)

    if etype in ("bubbles_burst", "bubbles_escape"):
        cc0 = safe_load("assets/sfx/water_bubbles.wav", mono=True, pitch=1.02 * p_var)
        syn = synth_bubbles(2.1, rng)
        if cc0 is not None:
            seg = norm(bp(cc0[: samples(2.6)], 180, 4200))
            n = max(len(seg), len(syn))
            out = np.zeros(n)
            out[: len(seg)] += seg * 0.80
            out[: len(syn)] += syn * 0.45
            return fade(norm(out), 0.04, 0.18)
        return syn

    if etype in ("arrow_pop", "pressure_tick", "chart_rise"):
        freq = {"arrow_pop": 880.0, "pressure_tick": 1120.0, "chart_rise": 740.0}[etype] * p_var
        return synth_ui_tick(rng, freq=freq)

    if etype == "badge_stamp":
        th = lp(brown(0.16, rng), 260) * env_exp(0.16, 0.032)
        ck = synth_ui_tick(rng, freq=620.0)
        out = np.zeros(max(len(th), len(ck)))
        out[: len(th)] += norm(th) * 0.85
        out[: len(ck)] += ck * 0.72
        return fade(norm(out), 0.002, 0.03)

    if etype == "plimsoll_ping":
        return synth_brass_chime(rng, root_hz=784.0, tail=0.85)

    if etype == "water_pour":
        cc0 = safe_load("assets/sfx/water_drip.wav", mono=True, pitch=0.92)
        flow = swept_bp(pink(2.4, rng), np.linspace(650, 1450, samples(2.4)), bw_ratio=0.42) * env_ar(2.4, 0.22, 0.45)
        if cc0 is not None:
            seg = norm(bp(cc0[: samples(2.4)], 220, 4400)) * env_ar(min(len(cc0), samples(2.4)), 0.12, 0.35)
            n = max(len(seg), len(flow))
            out = np.zeros(n)
            out[: len(seg)] += seg * 0.76
            out[: len(flow)] += norm(flow) * 0.48
            return fade(norm(out), 0.04, 0.16)
        return fade(norm(flow), 0.04, 0.16)

    if etype == "water_drip":
        cc0 = safe_load("assets/sfx/water_drip.wav", mono=True, pitch=1.08)
        if cc0 is not None:
            return fade(norm(hp(cc0[: samples(1.3)], 160)), 0.02, 0.12)
        return synth_bubbles(1.1, rng)

    if etype == "scale_tip":
        cc0 = safe_load("assets/sfx/metal_ring.wav", mono=True, pitch=1.10)
        cl = synth_metal_clank(rng, pitch=1.18)
        if cc0 is not None:
            seg = norm(hp(cc0[: samples(1.2)], 180)) * env_exp(min(len(cc0), samples(1.2)), 0.32)
            n = max(len(seg), len(cl))
            out = np.zeros(n)
            out[: len(seg)] += seg * 0.65
            out[: len(cl)] += cl * 0.55
            return fade(norm(out), 0.004, 0.08)
        return cl

    if etype == "origami_ignite":
        return synth_origami_fold(rng, stage=0)

    if etype == "origami_fold_1":
        cc0 = safe_load("assets/sfx/paper_fold_1.wav", mono=True, pitch=0.86)
        syn = synth_origami_fold(rng, stage=1)
        if cc0 is not None:
            n = max(len(cc0), len(syn))
            out = np.zeros(n)
            out[: len(syn)] += syn * 0.85
            out[: len(cc0)] += norm(hp(cc0, 120)) * 0.42
            return fade(norm(out), 0.005, 0.08)
        return syn

    if etype == "origami_fold_2":
        cc0 = safe_load("assets/sfx/paper_fold_2.wav", mono=True, pitch=0.92)
        syn = synth_origami_fold(rng, stage=2)
        if cc0 is not None:
            n = max(len(cc0), len(syn))
            out = np.zeros(n)
            out[: len(syn)] += syn * 0.85
            out[: len(cc0)] += norm(hp(cc0, 120)) * 0.42
            return fade(norm(out), 0.005, 0.08)
        return syn

    if etype == "origami_lock":
        cc0 = safe_load("assets/sfx/metal_clank.wav", mono=True, pitch=0.92)
        syn = synth_origami_fold(rng, stage=3)
        if cc0 is not None:
            n = max(len(cc0), len(syn))
            out = np.zeros(n)
            out[: len(syn)] += syn * 0.82
            out[: len(cc0)] += norm(hp(cc0, 70)) * 0.58
            return fade(norm(out), 0.004, 0.10)
        return syn

    if etype == "hull_touchdown":
        cc0 = safe_load("assets/sfx/water_plunge.wav", mono=True, pitch=0.76)
        syn = synth_splash(1.75, rng, heavy=1.4)
        if cc0 is not None:
            seg = norm(lp(hp(cc0[: samples(2.2)], 60), 3600))
            n = max(len(seg), len(syn))
            out = np.zeros(n)
            out[: len(seg)] += seg * 0.82
            out[: len(syn)] += syn * 0.55
            return fade(norm(out), 0.006, 0.16)
        return syn

    if etype == "water_surge":
        sw = swept_bp(pink(1.9, rng), np.linspace(260, 1180, samples(1.9)), bw_ratio=0.48) * env_ar(1.9, 0.25, 0.65)
        bub = synth_bubbles(1.4, rng)
        n = max(len(sw), len(bub))
        out = np.zeros(n)
        out[: len(sw)] += norm(sw) * 0.76
        out[: len(bub)] += bub * 0.36
        return fade(norm(out), 0.04, 0.18)

    if etype == "scale_balance_chime":
        return synth_brass_chime(rng, root_hz=523.25, tail=1.7)

    if etype == "outro_chime":
        c1 = synth_brass_chime(rng, root_hz=523.25, tail=2.4)
        c2 = synth_brass_chime(rng, root_hz=659.25, tail=2.2)
        c3 = synth_brass_chime(rng, root_hz=783.99, tail=2.0)
        n = max(len(c1), len(c2), len(c3))
        out = np.zeros(n)
        out[: len(c1)] += c1 * 0.65
        off1 = samples(0.11)
        out[off1 : min(n, off1 + len(c2))] += c2[: max(0, min(len(c2), n - off1))] * 0.55
        off2 = samples(0.22)
        out[off2 : min(n, off2 + len(c3))] += c3[: max(0, min(len(c3), n - off2))] * 0.50
        return fade(norm(out), 0.004, 0.22)

    if etype in ("cargo_drop_1", "cargo_drop_2", "cargo_drop_3"):
        pitch_map = {"cargo_drop_1": 0.94, "cargo_drop_2": 1.00, "cargo_drop_3": 1.07}
        p = pitch_map[etype]
        cc0 = safe_load("assets/sfx/metal_clank.wav", mono=True, pitch=p)
        thump = sweep(np.linspace(115 * p, 42, samples(0.26))) * env_exp(0.26, 0.07)
        slosh = swept_bp(pink(0.65, rng), np.linspace(780, 320, samples(0.65)), bw_ratio=0.45) * env_ar(0.65, 0.06, 0.40)
        n = max(samples(0.85), len(cc0) if cc0 is not None else 0)
        out = np.zeros(n)
        if cc0 is not None:
            out[: len(cc0)] += norm(hp(cc0, 75)) * 0.78
        else:
            cl = synth_metal_clank(rng, pitch=p)
            out[: len(cl)] += cl * 0.78
        out[: len(thump)] += norm(thump) * 0.68
        off = samples(0.08)
        out[off : off + len(slosh)] += norm(slosh) * 0.42
        return fade(norm(out), 0.003, 0.08)

    if etype == "hull_breach":
        cc0 = safe_load("assets/sfx/metal_ring.wav", mono=True, pitch=0.78)
        crack = hp(noise(0.14, rng), 700) * env_exp(0.14, 0.025)
        sub = sweep(np.linspace(160, 44, samples(0.28))) * env_exp(0.28, 0.08)
        n = max(samples(0.95), len(cc0) if cc0 is not None else 0)
        out = np.zeros(n)
        if cc0 is not None:
            out[: len(cc0)] += norm(hp(cc0, 90)) * 0.72
        out[: len(crack)] += norm(crack) * 0.78
        out[: len(sub)] += norm(sub) * 0.72
        return fade(norm(saturate(out, 1.4)), 0.002, 0.08)

    if etype == "flood_rush":
        cc0 = safe_load("assets/sfx/water_bubbles.wav", mono=True, pitch=0.88)
        rush = swept_bp(pink(2.6, rng), np.linspace(340, 1420, samples(2.6)), bw_ratio=0.52) * env_ar(2.6, 0.18, 0.65)
        n = max(len(rush), len(cc0) if cc0 is not None else 0)
        out = np.zeros(n)
        out[: len(rush)] += norm(rush) * 0.72
        if cc0 is not None:
            seg = norm(bp(cc0[:n], 160, 3600))
            out[: len(seg)] += seg * 0.58
        return fade(norm(out), 0.04, 0.18)

    if etype == "bulkhead_seal":
        cc0 = safe_load("assets/sfx/metal_clank.wav", mono=True, pitch=0.78)
        slam = sweep(np.linspace(135, 36, samples(0.30))) * env_exp(0.30, 0.08)
        hiss = bp(noise(0.26, rng), 1800, 6200) * env_ar(0.26, 0.02, 0.18)
        n = max(samples(0.95), len(cc0) if cc0 is not None else 0)
        out = np.zeros(n)
        if cc0 is not None:
            out[: len(cc0)] += norm(hp(cc0, 65)) * 0.85
        else:
            cl = synth_metal_clank(rng, pitch=0.78)
            out[: len(cl)] += cl * 0.85
        out[: len(slam)] += norm(slam) * 0.82
        off = samples(0.14)
        out[off : off + len(hiss)] += norm(hiss) * 0.42
        return fade(norm(saturate(out, 1.3)), 0.002, 0.08)

    if etype == "harbor_swell":
        sw = swept_bp(pink(3.2, rng), np.linspace(220, 680, samples(3.2)), bw_ratio=0.55) * env_ar(3.2, 0.8, 1.1)
        return fade(norm(sw), 0.1, 0.35)

    return None


def build_living_ambience(dur, rng):
    n = samples(dur)
    bed = np.zeros((n, 2), dtype=np.float64)

    # 1. Warm subtle studio room air (continuous foundation)
    room_air = lp(hp(pink(dur, rng), 60), 1450)
    bed += stereo_wide(norm(room_air), delay_ms=14.0) * 0.22

    # 2. Genuine CC0 gentle coastal ocean waves bed (crossfaded cleanly across duration)
    ocean = safe_load("assets/sfx/ocean_gentle.wav", mono=False, pitch=1.0)
    if ocean is not None:
        if ocean.ndim == 1:
            ocean = stereo_wide(ocean, 13.0)
        ocean = lp(hp(ocean, 80), 3200)
        ocean = norm(ocean) * 0.52
        seg_len = len(ocean)
        xfade = min(samples(2.2), seg_len // 4)
        pos = 0
        while pos < n:
            take = min(seg_len, n - pos)
            chunk = ocean[:take].copy()
            if pos > 0 and take > xfade:
                chunk = fade(chunk, xfade / SR, 0.0)
            if pos + take < n and take > xfade:
                chunk = fade(chunk, 0.0, xfade / SR)
            bed[pos : pos + take] += chunk
            if seg_len <= xfade:
                break
            pos += seg_len - xfade
    else:
        # Fallback procedural ocean swell
        t = time_axis(dur)
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 7.8)
        waves = lp(hp(pink(dur, rng), 85), 2400) * swell
        bed += stereo_wide(norm(waves), 16.0) * 0.48

    # 3. Gentle swell lift during S9 grand pop-up sea finale (88.7 -> 97.5s)
    t = time_axis(dur)
    s9_lift = 1.0 + 0.45 * np.clip((t - 88.5) / 3.0, 0.0, 1.0)
    bed *= s9_lift[:, None]

    # 4. Deliberate dramatic hush right before S4 Signature Shot origami ignition (37.65 -> 38.52s)
    hush = np.ones(n, dtype=np.float64)
    i0, i1, i2, i3 = samples(37.45), samples(37.75), samples(38.45), samples(38.68)
    if i3 < n:
        hush[i0:i1] = np.linspace(1.0, 0.14, i1 - i0)
        hush[i1:i2] = 0.14
        hush[i2:i3] = np.linspace(0.14, 1.0, i3 - i2)
    bed *= hush[:, None]

    return fade(bed, 0.35, 0.85)


def main():
    with open("audio/events.json", "r", encoding="utf-8") as f:
        ev_data = json.load(f)
    dur = float(ev_data["dur"])
    events = ev_data["ev"]

    rng = make_rng(2026)
    vo, fx, amb = bus(dur), bus(dur), bus(dur)

    # 1. Narration voice stem (compressed cleanly, offset by LEAD_IN = 0.85s matching VTT!)
    narr = safe_load("audio/narration.wav", mono=True)
    if narr is None:
        raise RuntimeError("Missing audio/narration.wav!")
    narr = compress(hp(narr, 65), threshold=0.28, ratio=3.0)
    add(vo, narr, at_sec=LEAD_IN, gain=0.96, pan=0.0)

    # 2. Event-synced hybrid foley stem
    matched = 0
    unmatched = []
    for e in events:
        sig = build_event_sound(e, rng)
        if sig is not None:
            matched += 1
            gain = float(e.get("v", 1.0)) * 0.56
            pan = float(e.get("pan", rng.uniform(-0.25, 0.25)))
            add(fx, sig, at_sec=float(e["t"]), gain=gain, pan=pan)
        else:
            unmatched.append(e["type"])

    fx = room(fx, size=0.32, mix=0.18, predelay=0.012, damp=0.58)

    # 3. Living stereo ambience stem, ducked cleanly underneath narration
    amb_bed = build_living_ambience(dur, rng)
    amb = duck(amb_bed * 0.25, vo, amount=0.52, threshold=0.018, hold=0.24, smooth=0.18)

    mix = limit(vo + fx + amb, ceiling=0.94)
    save_wav("audio/mix.wav", mix, SR)

    db = lambda b: 20.0 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)
    print(f"events {matched}/{len(events)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")
    if unmatched:
        print(f"[ERROR] Unmatched event types: {sorted(set(unmatched))}")
        sys.exit(1)


if __name__ == "__main__":
    main()
