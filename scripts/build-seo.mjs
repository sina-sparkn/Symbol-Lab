import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const TEMPLATE_PATH = path.join(DIST_DIR, "index.html");
const CATS_PATH = path.join(ROOT, "public", "icons", "categories.json");
const SITE_URL = "https://sf-symbols.vercel.app";

if (!fs.existsSync(TEMPLATE_PATH) || !fs.existsSync(CATS_PATH)) {
  console.warn("Skipping SEO prerender: dist/index.html or public/icons/categories.json missing.");
  process.exit(0);
}

const KEY_TO_LABEL = {
  camera__photos: "camera & photos",
  objects__tools: "objects & tools",
  privacy__security: "privacy & security",
  text_formatting: "text formatting",
  indicies: "indices",
};

const formatLabel = (key) => KEY_TO_LABEL[key] ?? key.replace(/__/g, " & ").replace(/_/g, " ");
const toTitleCase = (label) =>
  label
    .split(" ")
    .map((w) => (w === "&" ? "&" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
const slugify = (label) =>
  label
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const iconToSourceSample = (names) =>
  names
    .slice(0, 12)
    .map((n) =>
      n
        .replace(/^sfBrand/, "")
        .replace(/^sf/, "")
        .replace(/([a-z])([A-Z])/g, "$1.$2")
        .replace(/([a-zA-Z])([0-9])/g, "$1.$2")
        .replace(/([0-9])([a-zA-Z])/g, "$1.$2")
        .toLowerCase()
    );

const template = fs.readFileSync(TEMPLATE_PATH, "utf8");
const categories = JSON.parse(fs.readFileSync(CATS_PATH, "utf8"));
const today = new Date().toISOString().slice(0, 10);

const sitemapUrls = [{ loc: `${SITE_URL}/`, lastmod: today }];
let generated = 0;

for (const [catKey, names] of Object.entries(categories).sort(([a], [b]) => a.localeCompare(b))) {
  const rawLabel = formatLabel(catKey);
  const label = toTitleCase(rawLabel);
  const slug = slugify(rawLabel);
  const count = Array.isArray(names) ? names.length : 0;
  const canonical = `${SITE_URL}/category/${slug}`;
  const title = `${label} Icons & Symbols (${count}) — Symbol Lab`;
  const description = `Browse, search, and copy ${count} ${label} vector icons as reusable React JSX components or clean SVG markup. Independent web tool, not affiliated with Apple Inc.`;
  const sample = iconToSourceSample(Array.isArray(names) ? names : []);

  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript><main><h1>${escapeHtml(label)} Icons &amp; Symbols</h1><p>${escapeHtml(description)}</p>${sample.length ? `<p>Includes: ${escapeHtml(sample.join(", "))}.</p>` : ""}</main></noscript>`
  );

  const outDir = path.join(DIST_DIR, "category", slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  sitemapUrls.push({ loc: canonical, lastmod: today });
  generated += 1;
}

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map(
    (u) => `  <url><loc>${escapeHtml(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`
  ),
  "</urlset>",
  "",
].join("\n");

fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemapXml);
fs.writeFileSync(path.join(ROOT, "public", "sitemap.xml"), sitemapXml);

console.log(`Generated ${generated} static category SEO shells and updated sitemap.xml (${sitemapUrls.length} URLs).`);
