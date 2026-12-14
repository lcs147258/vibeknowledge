import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire("/tmp/pw/package.json");
const { chromium } = require("playwright");

const root = path.dirname(new URL(import.meta.url).pathname);
const outDir = process.env.FRAMES || "/tmp/hours-frames";
const stills = process.argv.slice(2).map(Number).filter((n) => !Number.isNaN(n));

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(root, "index.html")).href, { waitUntil: "load" });
await page.waitForFunction(() => window.READY === true);

const dur = await page.evaluate(() => window.DUR);
const times = stills.length ? stills : Array.from({ length: Math.round(dur * 30) }, (_, i) => i / 30);
for (const t of times) {
  await page.evaluate((time) => window.render(time), t);
  const name = stills.length ? `still-${t.toFixed(2).replace(".", "_")}.png` : `${String(Math.round(t * 30)).padStart(4, "0")}.jpg`;
  await page.screenshot({
    path: path.join(outDir, name),
    type: stills.length ? "png" : "jpeg",
    quality: stills.length ? undefined : 90,
  });
}
await browser.close();
await writeFile(path.join(outDir, "done.txt"), String(times.length));
console.log(`wrote ${times.length} frames to ${outDir}`);
