// Generates the app icons and iPhone splash screens in public/. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // pre-installed globally in dev containers
import { mkdirSync, writeFileSync } from "node:fs";

const mark = (scale = 1) => {
  // Progress ring (amber arc ~70%) with a check mark, centred in a 512 box.
  const s = scale, c = 256, r = 150 * s, w = 36 * s;
  const circ = 2 * Math.PI * r;
  return `
  <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="${w}"/>
  <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#fbbf24" stroke-width="${w}" stroke-linecap="round"
    stroke-dasharray="${circ * 0.7} ${circ}" transform="rotate(-90 ${c} ${c})"/>
  <path d="M${c - 66 * s} ${c + 6 * s}l${46 * s} ${46 * s} ${88 * s} -${100 * s}" fill="none" stroke="#ffffff" stroke-width="${40 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
};
const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#3730a3"/></linearGradient></defs>`;

const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<rect width="512" height="512" rx="112" fill="url(#g)"/>${mark(1)}</svg>`;
const square = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<rect width="512" height="512" fill="url(#g)"/>${mark(scale)}</svg>`;
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <circle cx="256" cy="256" r="170" fill="none" stroke="#fff" stroke-width="56"/>
  <path d="M176 262l56 56 106-122" fill="none" stroke="#fff" stroke-width="60" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

writeFileSync("public/icon.svg", rounded);
const png = (svg, size, out) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toFile(out);
await png(rounded, 192, "public/icon-192.png");
await png(rounded, 512, "public/icon-512.png");
await png(square(0.78), 512, "public/icon-maskable-512.png");
await png(square(0.92), 180, "public/apple-touch-icon.png");
await png(badge, 96, "public/badge-96.png");

// iPhone splash screens (portrait): [css width, css height, pixel ratio]
export const SPLASH = [[430, 932, 3], [393, 852, 3], [390, 844, 3], [428, 926, 3], [414, 896, 3], [375, 812, 3], [414, 896, 2], [375, 667, 2], [320, 568, 2]];
mkdirSync("public/splash", { recursive: true });
const browser = await chromium.launch();
for (const [w, h, dpr] of SPLASH) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;800&display=block" rel="stylesheet"></head>
  <body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:#f6f5fb;font-family:'Plus Jakarta Sans',sans-serif">
    <div style="width:${Math.round(w * 0.3)}px;height:${Math.round(w * 0.3)}px;filter:drop-shadow(0 12px 28px rgba(55,48,163,.35))">${rounded.replace("<svg ", '<svg width="100%" height="100%" ')}</div>
    <div style="text-align:center"><div style="font-size:12px;font-weight:800;letter-spacing:.18em;color:#4f46e5">2027</div>
    <div style="font-size:24px;font-weight:800;color:#1b1a2e;letter-spacing:-.3px">My Life Planner</div></div>
  </body></html>`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/splash/splash-${w * dpr}x${h * dpr}.png` });
  await page.close();
}
await browser.close();
console.log("icons and splash screens written");
