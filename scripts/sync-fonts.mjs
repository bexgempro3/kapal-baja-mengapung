#!/usr/bin/env node
/**
 * Copy exact latin WOFF2 font faces from installed @fontsource packages into assets/fonts/
 * so index.html loads 100% self-hosted fonts with zero external network dependencies.
 */
import * as fs from "node:fs";
import * as path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "assets", "fonts");
fs.mkdirSync(outDir, { recursive: true });

const mapping = [
  {
    pkg: "@fontsource/fraunces/files",
    match: /^fraunces-latin-700-normal\.woff2$/,
    fallback: /fraunces-latin-.*700.*\.woff2$/,
    out: "fraunces-700.woff2",
  },
  {
    pkg: "@fontsource/fraunces/files",
    match: /^fraunces-latin-900-normal\.woff2$/,
    fallback: /fraunces-latin-.*(800|900|700).*\.woff2$/,
    out: "fraunces-900.woff2",
  },
  {
    pkg: "@fontsource/plus-jakarta-sans/files",
    match: /^plus-jakarta-sans-latin-400-normal\.woff2$/,
    fallback: /plus-jakarta-sans-latin-400.*\.woff2$/,
    out: "jakarta-400.woff2",
  },
  {
    pkg: "@fontsource/plus-jakarta-sans/files",
    match: /^plus-jakarta-sans-latin-600-normal\.woff2$/,
    fallback: /plus-jakarta-sans-latin-600.*\.woff2$/,
    out: "jakarta-600.woff2",
  },
  {
    pkg: "@fontsource/plus-jakarta-sans/files",
    match: /^plus-jakarta-sans-latin-700-normal\.woff2$/,
    fallback: /plus-jakarta-sans-latin-700.*\.woff2$/,
    out: "jakarta-700.woff2",
  },
  {
    pkg: "@fontsource/jetbrains-mono/files",
    match: /^jetbrains-mono-latin-500-normal\.woff2$/,
    fallback: /jetbrains-mono-latin-500.*\.woff2$/,
    out: "jetbrains-500.woff2",
  },
  {
    pkg: "@fontsource/jetbrains-mono/files",
    match: /^jetbrains-mono-latin-700-normal\.woff2$/,
    fallback: /jetbrains-mono-latin-700.*\.woff2$/,
    out: "jetbrains-700.woff2",
  },
];

for (const item of mapping) {
  const dir = path.join(root, "node_modules", item.pkg);
  if (!fs.existsSync(dir)) {
    throw new Error(`Missing font package directory: ${dir}`);
  }
  const files = fs.readdirSync(dir);
  const picked = files.find((f) => item.match.test(f)) || files.find((f) => item.fallback.test(f));
  if (!picked) {
    throw new Error(`No matching woff2 in ${dir} for ${item.out}`);
  }
  fs.copyFileSync(path.join(dir, picked), path.join(outDir, item.out));
  console.log(`Synced font: ${item.out} <- ${picked}`);
}
