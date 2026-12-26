import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const PKG_DIR = path.join(ROOT, "node_modules", "@bradleyhodges", "sfsymbols");
const MODULE_DIR = path.join(PKG_DIR, "dist", "module");
const OUT_DIR = path.join(ROOT, "public", "icons");
const BY_CAT_DIR = path.join(OUT_DIR, "by-category");

const categoriesFile = path.join(MODULE_DIR, "_categories.js");
if (!fs.existsSync(categoriesFile)) {
  console.error(
    "ERROR: node_modules/@bradleyhodges/sfsymbols/dist/module/_categories.js not found. Run npm install."
  );
  process.exit(1);
}

const pkgMeta = JSON.parse(
  fs.readFileSync(path.join(PKG_DIR, "package.json"), "utf8")
);
const { categoryMappings: rawMappings } = await import(
  pathToFileURL(categoriesFile).href
);

// Upstream meta-categories are release logs or animation capability tags, not topic categories.
const META_CATEGORIES = new Set(["whats_new", "draw", "variable"]);

/** Assign an orphan icon (only present in dropped meta-categories) to its semantic category. */
function classifyOrphan(name) {
  if (/^sf(AirplayAudio|MusicNoteList|ListAndFilm)/.test(name)) return "media";
  if (/^sf(Slowmo|Timelapse)/.test(name)) return "camera__photos";
  if (/^sfBadgePlusRadiowaves/.test(name)) return "connectivity";
  if (/^sf(Envelope|Mail)/.test(name)) return "communication";
  if (/^sfChart/.test(name)) return "commerce";
  if (/^sfOpticid/.test(name)) return "privacy__security";
  if (/^sfHelm/.test(name)) return "transportation";
  if (/^sf(Sun|Rays|AqiMedium|HeatWaves|Thermometer|Umbrella)/.test(name)) {
    return "weather";
  }
  if (/^sf(WaveformPathEcg|HeartGauge)/.test(name)) return "health";
  if (/^sf(Power|Togglepower|Alternatingcurrent|Directcurrent)/.test(name)) {
    return "devices";
  }
  if (/^sf(PlusMinus|MinusPlus)/.test(name)) return "math";
  if (
    /^sf(Text|List|Ellipsis|SquareTextSquare|Line[23]Horizontal)/.test(name)
  ) {
    return "text_formatting";
  }
  if (
    /^sf(Arrow|Arrowtriangle|DockArrow|MenubarArrow|RectanglePortraitAndArrow|SquareAndArrow)/.test(
      name
    )
  ) {
    return "arrows";
  }
  if (
    /^sf(Grid|DotCrosshair|DotSquare|InsetFilled|PlusCircleDashed|PlusSquareDashed|SlashCircle|SmallcircleCircle|SquareStack3d|XmarkOctagon)/.test(
      name
    )
  ) {
    return "shapes";
  }
  return "objects__tools";
}

function hasModuleFile(name) {
  return (
    /^sf[A-Za-z0-9_]+$/.test(name) &&
    fs.existsSync(path.join(MODULE_DIR, `${name}.js`))
  );
}

// Build clean topic-only categoryMappings (no meta-categories, no duplicates)
const categoryMappings = {};
const iconToCats = new Map();

for (const [catKey, names] of Object.entries(rawMappings)) {
  if (META_CATEGORIES.has(catKey)) continue;
  const unique = Array.from(new Set(names)).filter(hasModuleFile);
  categoryMappings[catKey] = unique;
  for (const n of unique) {
    if (!iconToCats.has(n)) iconToCats.set(n, []);
    iconToCats.get(n).push(catKey);
  }
}

// Re-home any icon that existed ONLY inside dropped meta-categories
let rehomedCount = 0;
for (const catKey of META_CATEGORIES) {
  const names = rawMappings[catKey];
  if (!Array.isArray(names)) continue;
  for (const name of names) {
    if (iconToCats.has(name) || !hasModuleFile(name)) continue;
    const target = classifyOrphan(name);
    if (!categoryMappings[target]) categoryMappings[target] = [];
    categoryMappings[target].push(name);
    iconToCats.set(name, [target]);
    rehomedCount += 1;
  }
}

// Load only the referenced sf*.js modules in bounded parallel batches
const allNames = Array.from(iconToCats.keys());
const rawIcons = new Map();
const BATCH_SIZE = 128;

for (let i = 0; i < allNames.length; i += BATCH_SIZE) {
  const batch = allNames.slice(i, i + BATCH_SIZE);
  const loaded = await Promise.all(
    batch.map(async (name) => {
      const mod = await import(
        pathToFileURL(path.join(MODULE_DIR, `${name}.js`)).href
      );
      const data = mod[name] ?? mod.default;
      if (!data || typeof data !== "object") return null;
      return [name, data];
    })
  );
  for (const entry of loaded) {
    if (entry) rawIcons.set(entry[0], entry[1]);
  }
}

const cleanIcon = (name) => {
  const icon = rawIcons.get(name);
  if (!icon) return null;
  const cats = iconToCats.get(name);
  if (!cats || cats.length === 0) return icon;
  return { ...icon, categories: cats };
};

// Drop numbered upstream clone icons (e.g. "arrow.backward.square.fill 2")
// only when the unnumbered base icon exists with byte-for-byte identical geometry.
const geomKey = (icon) =>
  `${icon.viewBox}|${icon.svgPathData
    .map((p) => `${p.d}|${p.fill ?? ""}|${p.fillOpacity ?? ""}`)
    .join(";;")}`;

const bySourceName = new Map();
for (const icon of rawIcons.values()) {
  if (typeof icon.sourceName === "string") {
    bySourceName.set(icon.sourceName, icon);
  }
}

const duplicateNames = new Set();
for (const [name, icon] of rawIcons.entries()) {
  if (typeof icon.sourceName !== "string" || !/ \d+(?=\.|$)/.test(icon.sourceName)) {
    continue;
  }
  const baseName = icon.sourceName.replace(/ \d+(?=\.|$)/g, "");
  const baseIcon = bySourceName.get(baseName);
  if (baseIcon && baseIcon !== icon && geomKey(baseIcon) === geomKey(icon)) {
    duplicateNames.add(name);
  }
}

if (duplicateNames.size > 0) {
  for (const catKey of Object.keys(categoryMappings)) {
    categoryMappings[catKey] = categoryMappings[catKey].filter(
      (n) => !duplicateNames.has(n)
    );
  }
}

fs.mkdirSync(BY_CAT_DIR, { recursive: true });

// 1. Write category index (tiny startup payload)
fs.writeFileSync(
  path.join(OUT_DIR, "categories.json"),
  JSON.stringify(categoryMappings)
);

// 2. Write per-category JSON shards in place so live dev servers never hit a missing-file window
const symbolMap = {};
const writtenShards = new Set();
let shardCount = 0;

for (const [catKey, names] of Object.entries(categoryMappings)) {
  const safeKey = catKey.replace(/[^a-zA-Z0-9_-]/g, "_");
  const shard = {};
  for (const name of names) {
    const icon = cleanIcon(name);
    if (!icon) continue;
    shard[name] = icon;
    if (!symbolMap[name]) {
      symbolMap[name] = safeKey;
    }
  }
  const filename = `${safeKey}.json`;
  fs.writeFileSync(path.join(BY_CAT_DIR, filename), JSON.stringify(shard));
  writtenShards.add(filename);
  shardCount += 1;
}

// Remove any obsolete shard files from prior builds
for (const existing of fs.readdirSync(BY_CAT_DIR)) {
  if (!writtenShards.has(existing)) {
    fs.rmSync(path.join(BY_CAT_DIR, existing), { force: true });
  }
}

fs.writeFileSync(
  path.join(OUT_DIR, "symbol-map.json"),
  JSON.stringify(symbolMap)
);

fs.writeFileSync(
  path.join(OUT_DIR, "meta.json"),
  JSON.stringify({
    version: pkgMeta.version,
    totalIcons: Object.keys(symbolMap).length,
    categoryShards: shardCount,
  })
);

console.log(
  `Built ${shardCount} static JSON shards (${Object.keys(symbolMap).length} icons, re-homed ${rehomedCount}, removed ${duplicateNames.size} duplicate clones) in public/icons/`
);
