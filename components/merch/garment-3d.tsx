"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Hand } from "lucide-react";
import { merch } from "@/lib/merch/config";
import { mockupSvg, silhouette, type Outline, type Assets } from "@/lib/merch/artwork";
import type { Layer } from "@/lib/merch/schema";

// A 3D garment you can turn and zoom, wearing the buyer's live design.
// The shape is built from the same outline as the 2D drawings, "inflated" like a soft garment:
// a front and a back surface that meet at the edges. Both surfaces are textured with the exact
// mockup artwork (the same code as the print files), so every change shows up instantly.

type Props = {
  kind: "hoodie" | "tee"; garment: string; ink: string; name: Outline | null; layers?: Layer[]; assets?: Assets;
  className?: string; label: string;
};

const GRID_X = 168, GRID_Y = 196; // mesh resolution
const DEPTH = 0.22; // how puffy, relative to width

/** Render one side of the mockup to a canvas (transparent outside the garment). */
function paint(canvas: HTMLCanvasElement, svg: string): Promise<void> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const g = canvas.getContext("2d")!;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      res();
    };
    img.onerror = () => res();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/** Inside/outside mask of the garment and how far each cell is from the edge (two-pass chamfer). */
function maskAndDepth(kind: "hoodie" | "tee") {
  const s = silhouette(kind);
  const c = document.createElement("canvas");
  c.width = GRID_X; c.height = GRID_Y;
  const g = c.getContext("2d")!;
  g.scale(GRID_X / s.w, GRID_Y / s.h);
  g.fillStyle = "#000";
  for (const d of s.paths) g.fill(new Path2D(d));
  const a = g.getImageData(0, 0, GRID_X, GRID_Y).data;
  const inside = new Uint8Array(GRID_X * GRID_Y);
  const dist = new Float32Array(GRID_X * GRID_Y);
  for (let i = 0; i < inside.length; i++) { inside[i] = a[i * 4 + 3] > 127 ? 1 : 0; dist[i] = inside[i] ? 1e6 : 0; }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= GRID_X || y >= GRID_Y ? 0 : dist[y * GRID_X + x]);
  for (let y = 0; y < GRID_Y; y++) for (let x = 0; x < GRID_X; x++) { const i = y * GRID_X + x; if (inside[i]) dist[i] = Math.min(dist[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = GRID_Y - 1; y >= 0; y--) for (let x = GRID_X - 1; x >= 0; x--) { const i = y * GRID_X + x; if (inside[i]) dist[i] = Math.min(dist[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  return { inside, dist, aspect: s.h / s.w };
}

export function Garment3D({ kind, garment, ink, name, layers, assets, className = "", label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ update: (front: string, back: string) => void; reset: () => void } | null>(null);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const [ready, setReady] = useState(0);
  const [logoSvg, setLogoSvg] = useState<string | null>(null);

  // The textures are drawn through an <img>, which can't load other files, so the logo goes in inline.
  useEffect(() => { fetch(merch.logoUrl).then((r) => r.text()).then((t) => setLogoSvg(t.startsWith("<svg") ? t : null)).catch(() => {}); }, []);

  // Build the scene once per garment kind.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.touchAction = "none";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 0, 5.4);
      // Studio lighting: a soft room for reflections, a key light and a rim light.
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
      scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcfcf, 0.45));
      const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(2.5, 3, 4); scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(-3, 1.5, -4); scene.add(rim);

      // geometry: front and back sheets over the masked grid, puffed by distance to the edge
      const { inside, dist, aspect } = maskAndDepth(kind);
      let maxD = 1; for (const v of dist) if (v < 1e6 && v > maxD) maxD = v;
      const width = 2, height = width * aspect, depth = width * DEPTH;
      const build = (sign: 1 | -1) => {
        const pos: number[] = [], uv: number[] = [], idx: number[] = [];
        const id = new Int32Array((GRID_X + 1) * (GRID_Y + 1)).fill(-1);
        const near = (x: number, y: number) => { // a corner is in if any touching cell is in
          for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const cx = x + dx, cy = y + dy; if (cx >= 0 && cy >= 0 && cx < GRID_X && cy < GRID_Y && inside[cy * GRID_X + cx]) return true; }
          return false;
        };
        const depthAt = (x: number, y: number) => {
          let m = 0, n = 0;
          for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const cx = x + dx, cy = y + dy; const ok = cx >= 0 && cy >= 0 && cx < GRID_X && cy < GRID_Y && inside[cy * GRID_X + cx]; m += ok ? dist[cy * GRID_X + cx] : 0; n++; }
          const t = Math.min(1, (m / n) / (maxD * 0.55));
          const u = x / GRID_X, v = y / GRID_Y;
          // gentle folds: a few long, soft waves across the fabric, stronger near the hem and sleeves
          const fold = (Math.sin(u * 9.0 + v * 3.1) * 0.5 + Math.sin(u * 4.3 - v * 11.7) * 0.35 + Math.sin(v * 17.0 + u * 1.7) * 0.15) * (0.35 + v * 0.65);
          return Math.sqrt(t) * depth * 0.5 * (1 + fold * 0.035 * t); // round at the edges, flatter in the middle
        };
        for (let y = 0; y <= GRID_Y; y++) for (let x = 0; x <= GRID_X; x++) {
          if (!near(x, y)) continue;
          const u = x / GRID_X, v = y / GRID_Y;
          id[y * (GRID_X + 1) + x] = pos.length / 3;
          pos.push((u - 0.5) * width, (0.5 - v) * height, sign * depthAt(x, y));
          uv.push(sign === 1 ? u : 1 - u, 1 - v); // the back texture is drawn as seen from behind
        }
        for (let y = 0; y < GRID_Y; y++) for (let x = 0; x < GRID_X; x++) {
          if (!inside[y * GRID_X + x]) continue;
          const a = id[y * (GRID_X + 1) + x], b = id[y * (GRID_X + 1) + x + 1], c = id[(y + 1) * (GRID_X + 1) + x], d = id[(y + 1) * (GRID_X + 1) + x + 1];
          if (sign === 1) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
      };
      const mk = () => { const c = document.createElement("canvas"); c.width = 1200; c.height = 1400; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return { c, t }; };
      const tf = mk(), tb = mk();
      // A knit texture for the bump map, so the light catches the fabric.
      const knit = (() => {
        const c = document.createElement("canvas"); c.width = c.height = 256;
        const g = c.getContext("2d")!; const img = g.createImageData(256, 256);
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
          const v = 128 + Math.sin(x * 0.9) * 10 * Math.sin(y * 0.45) + (Math.random() - 0.5) * 22;
          const i = (y * 256 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(42, 48); return t;
      })();
      const mat = (t: InstanceType<typeof THREE.CanvasTexture>) => new THREE.MeshPhysicalMaterial({
        map: t, roughness: 0.9, metalness: 0, sheen: 0.35, sheenRoughness: 0.75, sheenColor: new THREE.Color(0xffffff).multiplyScalar(0.12),
        bumpMap: knit, bumpScale: 0.05, envMapIntensity: 0.1, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide,
      });
      const group = new THREE.Group();
      const front = new THREE.Mesh(build(1), mat(tf.t)), back = new THREE.Mesh(build(-1), mat(tb.t));
      group.add(front, back);
      scene.add(group);
      // A soft contact shadow on the floor.
      const shadow = (() => {
        const c = document.createElement("canvas"); c.width = c.height = 128;
        const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
        gr.addColorStop(0, "rgba(0,0,0,0.28)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.1, width * 0.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = -height / 2 - 0.02; return m;
      })();
      scene.add(shadow);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.enablePan = false;
      controls.minDistance = 2.6; controls.maxDistance = 7.5;
      controls.minPolarAngle = Math.PI * 0.28; controls.maxPolarAngle = Math.PI * 0.72;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.6;
      controls.addEventListener("start", () => { controls.autoRotate = false; setHint(false); });

      const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%"; camera.aspect = w / h; camera.updateProjectionMatrix(); };
      size();
      const ro = new ResizeObserver(size); ro.observe(el);

      // Only draw while on screen.
      let visible = true, raf = 0;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) loop(); }, { threshold: 0.01 });
      io.observe(el);
      const loop = () => { if (!visible || disposed) { raf = 0; return; } controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
      loop();

      api.current = {
        async update(fsvg, bsvg) { await Promise.all([paint(tf.c, fsvg), paint(tb.c, bsvg)]); tf.t.needsUpdate = true; tb.t.needsUpdate = true; },
        reset() { controls.reset(); camera.position.set(0, 0, 5.4); controls.autoRotate = !reduce; },
      };
      setReady((n) => n + 1);
      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); controls.dispose();
        front.geometry.dispose(); back.geometry.dispose(); (front.material as { dispose(): void }).dispose(); (back.material as { dispose(): void }).dispose(); tf.t.dispose(); tb.t.dispose();
        knit.dispose(); pmrem.dispose(); scene.environment?.dispose(); shadow.geometry.dispose(); (shadow.material as { dispose(): void }).dispose();
        renderer.dispose(); renderer.domElement.remove(); api.current = null;
      };
    })().catch(() => setFailed(true));
    return () => { disposed = true; cleanup(); };
  }, [kind]);

  // Repaint the textures whenever the design changes.
  useEffect(() => {
    if (!api.current || !logoSvg) return;
    const base = { kind, garment, ink, name, layers, assets, logo: { svg: logoSvg } } as const;
    // Without the soft floor shadow: the 3D lighting does that job.
    const strip = (s: string) => s.replace(/ filter="url\(#lay\)"/, "");
    void api.current.update(strip(mockupSvg({ ...base, side: "front" })), strip(mockupSvg({ ...base, side: "back" })));
  }, [ready, logoSvg, kind, garment, ink, name, layers, assets]);

  if (failed) return null;
  return (
    <div className={className || "relative h-full w-full"}>
      <div ref={host} role="img" aria-label={label} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
        {hint && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium shadow-sm"><Hand className="size-3.5" aria-hidden="true" />Drag to turn · scroll or pinch to zoom</span>}
      </div>
      <button type="button" onClick={() => api.current?.reset()} aria-label="Reset the 3D view" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 shadow-sm hover:bg-white"><RotateCcw className="size-4" /></button>
    </div>
  );
}
