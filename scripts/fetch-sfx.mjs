#!/usr/bin/env node
/**
 * Fetch and convert all CC0 SFX declared in audio/sfx-manifest.json using scripts/sfx.mjs.
 * Tolerates individual download fallback queries so builds stay reliable.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

const manifestPath = path.resolve(process.argv[2] || "audio/sfx-manifest.json");
if (!fs.existsSync(manifestPath)) {
  console.log("No audio/sfx-manifest.json found; skipping CC0 fetch.");
  process.exit(0);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const items = Array.isArray(manifest.items) ? manifest.items : [];
const sfxScript = path.resolve("scripts/sfx.mjs");

for (const item of items) {
  const out = path.resolve(item.out);
  if (fs.existsSync(out) && fs.statSync(out).size > 1024) {
    console.log(`[skip] ${item.out} already exists`);
    continue;
  }
  const args = [sfxScript, "get"];
  if (item.url) {
    args.push("--url", item.url);
  } else if (item.query) {
    args.push(item.query);
    if (item.pick !== undefined) args.push("--pick", String(item.pick));
    if (item.maxDur !== undefined) args.push("--max-dur", String(item.maxDur));
  } else {
    continue;
  }
  if (item.trim) args.push("--trim", String(item.trim));
  args.push("--out", out);

  try {
    execFileSync("node", args, { stdio: "inherit" });
  } catch (err) {
    if (item.url && item.fallbackQuery) {
      console.warn(`[warn] Direct URL failed for ${item.out}; trying fallback query "${item.fallbackQuery}"...`);
      const fbArgs = [sfxScript, "get", item.fallbackQuery, "--max-dur", String(item.maxDur ?? 25), "--out", out];
      if (item.trim) fbArgs.push("--trim", String(item.trim));
      try {
        execFileSync("node", fbArgs, { stdio: "inherit" });
      } catch (err2) {
        console.warn(`[warn] Fallback also failed for ${item.out}: ${err2.message} (mix.py will synthesize backup)`);
      }
    } else {
      console.warn(`[warn] Failed fetching ${item.out}: ${err.message} (mix.py will synthesize backup)`);
    }
  }
}
