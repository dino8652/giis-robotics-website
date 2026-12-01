// Builds the Instagram Story ads (1080×1920) for the merch drop.
// Usage (from the repo root): node marketing/merch-stories/build.mjs
// Needs a Chromium browser (Brave or Chrome) for the PNGs and ffmpeg for the MP4.
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { execFileSync } from "child_process";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const out = resolve(here, "out");
mkdirSync(out, { recursive: true });
const photo = (n) => `file://${root}/public/merch/photos/${n}.webp`;
const font = (n) => `file://${root}/public/merch/fonts/${n}.woff`;

const STORIES = [
  { id: "01-your-name", img: "hoodie-black-back", label: "Merch drop · 2026–27", head: "Your name.<br>Our logo.", sub: "Club hoodie with your name printed on the back.", price: "Hoodie S$40" },
  { id: "02-your-art", img: "hoodie-black-back-art", label: "Design it yourself", head: "Draw it.<br>Upload it.<br>Wear it.", sub: "Text, shapes, drawings or your own image, previewed live in 3D.", price: "Your art" },
  { id: "03-tees", img: "tee-black-front", label: "New · club tees", head: "Build-day<br>ready.", sub: "Drifit or cotton, black, grey or white. Logo on the chest, you on the back.", price: "Tees from S$27" },
  { id: "04-her", img: "tee-grey-back", label: "For everyone", head: "Made<br>to order.", sub: "XS to 2XL. Ready in 7–10 working days, pick up at school.", price: "Order by link" },
];

const html = (s) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:ArchivoBlack;src:url(${font("archivo-black")})}
@font-face{font-family:JBM;src:url(${font("jetbrains-mono-800")})}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;background:#15121d;color:#fff;font-family:ArchivoBlack,sans-serif}
.ph{position:absolute;inset:0;background:url(${photo(s.img)}) center 30%/cover}
.scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(21,18,29,.55) 0%,rgba(21,18,29,0) 22%,rgba(21,18,29,0) 45%,rgba(21,18,29,.92) 78%,#15121d 100%)}
.top{position:absolute;top:250px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center;font-family:JBM;font-size:30px;letter-spacing:.12em;text-transform:uppercase}
.top b{display:flex;align-items:center;gap:16px}.top img{width:64px;height:64px}
.tag{background:#5b21f0;padding:12px 20px}
.bot{position:absolute;left:72px;right:72px;bottom:330px}
h1{font-size:132px;line-height:.95;letter-spacing:-.02em;text-transform:uppercase}
p{margin-top:28px;font-family:system-ui,-apple-system,sans-serif;font-weight:500;font-size:40px;line-height:1.3;color:#e9e6f5;max-width:880px}
.row{margin-top:40px;display:flex;flex-wrap:nowrap;white-space:nowrap;gap:20px;align-items:center;font-family:JBM;font-size:32px;text-transform:uppercase;letter-spacing:.06em}
.price{background:#fff;color:#15121d;padding:18px 26px}
.cta{border:3px solid #fff;padding:15px 26px}
</style></head><body><div class="ph"></div><div class="scrim"></div>
<div class="top"><b><img src="file://${root}/public/assets/img/mark.svg" alt="">GIIS Robotics</b><span class="tag">${s.label}</span></div>
<div class="bot"><h1>${s.head}</h1><p>${s.sub}</p><div class="row"><span class="price">${s.price}</span><span class="cta">giisrobotics.com/merch ↗</span></div></div>
</body></html>`;

const browsers = ["/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
const chrome = browsers.find(existsSync);
if (!chrome) throw new Error("No Chromium browser found");
for (const s of STORIES) {
  const f = resolve(here, "src", `${s.id}.html`);
  writeFileSync(f, html(s));
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1", `--window-size=1080,1920`, `--screenshot=${resolve(out, s.id + ".png")}`, `file://${f}`], { stdio: "ignore" });
  console.log("story", s.id);
}

// One 16-second Reel/Story video: each story 4 s with a slow zoom, cross-faded.
const inputs = STORIES.flatMap((s) => ["-loop", "1", "-t", "4.5", "-i", resolve(out, s.id + ".png")]);
const zoom = STORIES.map((_, i) => `[${i}:v]scale=1188:2112,zoompan=z='min(zoom+0.0006,1.06)':d=135:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30,trim=duration=4.5,setsar=1[v${i}]`).join(";");
const fades = `[v0][v1]xfade=transition=fade:duration=0.5:offset=4[a1];[a1][v2]xfade=transition=fade:duration=0.5:offset=8[a2];[a2][v3]xfade=transition=fade:duration=0.5:offset=12,format=yuv420p[v]`;
execFileSync("ffmpeg", ["-y", ...inputs, "-filter_complex", `${zoom};${fades}`, "-map", "[v]", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", resolve(out, "merch-story.mp4")], { stdio: "ignore" });
console.log("video merch-story.mp4");
