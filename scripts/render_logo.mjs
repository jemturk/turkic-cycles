// Renders every logo image from one drawing of the mark (the "round table": six people
// around a round table, an eight-pointed star in the middle). The same geometry is in
// src/components/AppMark.tsx and AnimatedSplash.tsx -- change all three together.
//
// Uses headless Edge (or Chrome) to rasterise the SVG, so edges are anti-aliased and
// transparent backgrounds stay transparent. Run: node scripts/render_logo.mjs
import { writeFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// --- The mark, in a 200-unit box centred on 0,0 -------------------------------------
export const COLORS = ["#14524F", "#E2582B", "#2A9D8F", "#F0B23E", "#14524F", "#E2582B"]; // clockwise from the top
export const STAR_COLOR = "#E2582B";
const rad = (d) => (d * Math.PI) / 180;
const n = (v) => +v.toFixed(2);
// Each person: a head, and a body whose inner edge is an arc of the table (radius 44).
const half = rad(26);
const bx = n(44 * Math.sin(half));
const by = n(-44 * Math.cos(half));
export const HEAD = { cx: 0, cy: -86, r: 12 };
export const BODY = `M ${-bx} ${by} A 44 44 0 0 1 ${bx} ${by} A ${bx} 28 0 0 0 ${-bx} ${by} Z`;
export const STAR = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 === 0 ? 26 : 26 * 0.42;
  const a = rad(-90 + i * 22.5);
  return `${n(r * Math.cos(a))},${n(r * Math.sin(a))}`;
}).join(" ");

function markSvg(size, { boxFraction, background, mono }) {
  const people = COLORS.map((c, k) => {
    const fill = mono ?? c;
    return `<g transform="rotate(${k * 60})" fill="${fill}"><circle cx="${HEAD.cx}" cy="${HEAD.cy}" r="${HEAD.r}"/><path d="${BODY}"/></g>`;
  }).join("");
  const box = 200 / boxFraction;
  const bg = background ? `<rect x="${-box / 2}" y="${-box / 2}" width="${box}" height="${box}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-box / 2} ${-box / 2} ${box} ${box}">${bg}${people}<polygon points="${STAR}" fill="${mono ?? STAR_COLOR}"/></svg>`;
}

// --- Every image: [path, size, options] ------------------------------------------------
// boxFraction: how much of the image the mark's 200-unit box fills.
const PEACH = "#FCEAD6"; // the icon ground (android adaptiveIcon.backgroundColor, too)
const OUTPUTS = [
  ["assets/icon.png", 1024, { boxFraction: 0.8 }],
  ["assets/icon-ios.png", 1024, { boxFraction: 0.68, background: PEACH }], // iOS: opaque, Apple rounds the corners
  ["store-assets/play-icon-512.png", 512, { boxFraction: 0.78 }],
  // Adaptive icon: launchers show only the middle 72 of its 108dp, cropped to a circle
  // or squircle. 0.48 fills about 70% of that visible circle's width -- the figures'
  // pointed edges make it read like the ~60% other launcher icons fill (0.42 looked
  // small beside them, 0.6 crowded).
  ["assets/android-icon-foreground.png", 512, { boxFraction: 0.48 }],
  ["assets/android-icon-monochrome.png", 432, { boxFraction: 0.48, mono: "#FFFFFF" }],
  ["assets/favicon.png", 256, { boxFraction: 1 }],
  ["assets/splash-icon.png", 1024, { boxFraction: 0.9 }],
  // Android tints the status-bar icon one colour from its alpha.
  ["assets/notification-icon.png", 96, { boxFraction: 0.98, mono: "#FFFFFF" }],
  // Emails load this from the website (scripts/build_email_templates.py).
  ["public/email/logo.png", 144, { boxFraction: 1 }],
];

// --- Rasterise with a headless browser over the DevTools protocol ----------------------
const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browser = BROWSERS.find(existsSync);
if (!browser) throw new Error("No Edge or Chrome found to render with");
const profile = mkdtempSync(join(tmpdir(), "render-logo-"));
const port = 9341;
const proc = spawn(browser, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 75 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  } catch {}
}
if (!target) throw new Error("The browser didn't start");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((r) => {
    const k = ++id;
    pending.set(k, r);
    ws.send(JSON.stringify({ id: k, method, params }));
  });

await send("Page.enable");
await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
try {
  for (const [path, size, options] of OUTPUTS) {
    await send("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    const html = `<!doctype html><html><body style="margin:0;overflow:hidden;background:transparent">${markSvg(size, options).replace("<svg ", '<svg style="display:block" ')}</body></html>`;
    await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") });
    await sleep(400);
    const { data } = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
    writeFileSync(join(ROOT, path), Buffer.from(data, "base64"));
    console.log("wrote", path);
  }
} finally {
  ws.close();
  proc.kill();
  // The browser can hold its profile folder for a moment after exiting (Windows).
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    console.log("left the browser's temporary profile at", profile);
  }
}
