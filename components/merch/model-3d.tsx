"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Hand, Loader2 } from "lucide-react";
import { merch } from "@/lib/merch/config";
import { garmentSheets, type GarmentModel } from "@/lib/merch/projection";
import type { Assets, Outline } from "@/lib/merch/artwork";
import type { Layer } from "@/lib/merch/schema";

// A real 3D garment model (hoodie or tee, via CGTrader; see lib/merch/projection.ts), wearing
// the buyer's live design. The garment colour comes from a uniform; the logo, back and sleeve prints
// are projected onto it from four print sheets drawn at real size.

type Props = { model: GarmentModel; garment: string; ink: string; name: Outline | null; layers?: Layer[]; assets?: Assets; className?: string; label: string; onFail?: () => void };

function paint(canvas: HTMLCanvasElement, svg: string): Promise<void> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => { const g = canvas.getContext("2d")!; g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(img, 0, 0, canvas.width, canvas.height); res(); };
    img.onerror = () => res();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function GarmentModel3D({ model: M, garment, ink, name, layers, assets, className = "", label, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ paint: (s: ReturnType<typeof garmentSheets>) => Promise<void>; colour: (hex: string) => void; reset: () => void } | null>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);
  const [logoSvg, setLogoSvg] = useState<string | null>(null);

  useEffect(() => { fetch(merch.logoUrl).then((r) => r.text()).then((t) => setLogoSvg(t.startsWith("<svg") ? t : null)).catch(() => {}); }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false, cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.touchAction = "none";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcfcf, 0.5));
      const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(2, 3, 4); scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 0.7); rim.position.set(-3, 2, -4); scene.add(rim);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

      const gltf = await new GLTFLoader().loadAsync(M.url);
      if (disposed) return;
      const normalMap = M.normalMap ? await new THREE.TextureLoader().loadAsync(M.normalMap).catch(() => null) : null;
      if (normalMap) { normalMap.flipY = false; normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping; }

      // print sheets
      const sheet = (wmm: number, hmm: number) => { const c = document.createElement("canvas"); c.width = Math.round(wmm * 2); c.height = Math.round(hmm * 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return { c, t }; };
      const W = M.x[1] - M.x[0], H = M.y[1] - M.y[0], D = M.z[1] - M.z[0];
      const sF = sheet(W, H), sB = sheet(W, H), sL = sheet(D, H), sR = sheet(D, H);
      const uniforms = {
        uBase: { value: new THREE.Color(garment) },
        uF: { value: sF.t }, uB: { value: sB.t }, uL: { value: sL.t }, uR: { value: sR.t },
        uMin: { value: new THREE.Vector3(M.x[0], M.y[0], M.z[0]) }, uSize: { value: new THREE.Vector3(W, H, D) },
        uLocal: { value: new THREE.Matrix4() },
      };

      const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, sheen: 0.35, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x222222), envMapIntensity: 0.12, side: THREE.DoubleSide, normalMap: normalMap ?? undefined, normalScale: new THREE.Vector2(0.6, 0.6) });
      material.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, uniforms);
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform mat4 uLocal;\nvarying vec3 vMm;\nvarying vec3 vMmN;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMm = (uLocal * vec4(position, 1.0)).xyz;\nvMmN = normalize(mat3(uLocal) * objectNormal);");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec3 uBase; uniform sampler2D uF; uniform sampler2D uB; uniform sampler2D uL; uniform sampler2D uR; uniform vec3 uMin; uniform vec3 uSize;\nvarying vec3 vMm; varying vec3 vMmN;")
          .replace("#include <map_fragment>", `
            vec3 n = normalize(vMmN);
            float v = (vMm.y - uMin.y) / uSize.y;
            vec4 cF = texture2D(uF, vec2((vMm.x - uMin.x) / uSize.x, v));
            vec4 cB = texture2D(uB, vec2(1.0 - (vMm.x - uMin.x) / uSize.x, v));
            vec4 cL = texture2D(uL, vec2(1.0 - (vMm.z - uMin.z) / uSize.z, v));
            vec4 cR = texture2D(uR, vec2((vMm.z - uMin.z) / uSize.z, v));
            vec4 w = pow(max(vec4(n.z, -n.z, n.x, -n.x), 0.0), vec4(3.0));
            w /= max(w.x + w.y + w.z + w.w, 1e-4);
            vec4 art = cF * w.x + cB * w.y + cL * w.z + cR * w.w;
            diffuseColor.rgb = mix(uBase, art.rgb / max(art.a, 1e-4), clamp(art.a, 0.0, 1.0));
          `);
      };

      const wrap = new THREE.Group();
      gltf.scene.traverse((o) => {
        const mesh = o as InstanceType<typeof THREE.Mesh>;
        if (!mesh.isMesh) return;
        mesh.updateMatrix();
        uniforms.uLocal.value.copy(mesh.matrix);
        mesh.material = material;
      });
      // centre it and size it to about 2 units tall
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
      gltf.scene.position.sub(centre);
      wrap.add(gltf.scene);
      wrap.scale.setScalar(2.1 / size.y);
      scene.add(wrap);

      // floor shadow
      const sc = document.createElement("canvas"); sc.width = sc.height = 128;
      const sg = sc.getContext("2d")!, gr = sg.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.08; scene.add(shadow);

      const home = new THREE.Vector3(0, 0.05, 5.2);
      camera.position.copy(home);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.enablePan = false;
      controls.minDistance = 2.4; controls.maxDistance = 8;
      controls.minPolarAngle = Math.PI * 0.25; controls.maxPolarAngle = Math.PI * 0.75;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.4;
      controls.addEventListener("start", () => { controls.autoRotate = false; setHint(false); });

      const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%"; camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el);
      let visible = true, raf = 0;
      const loop = () => { if (!visible || disposed) { raf = 0; return; } controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) loop(); }, { threshold: 0.01 });
      io.observe(el);
      loop();

      api.current = {
        async paint(s) { await Promise.all([paint(sF.c, s.front), paint(sB.c, s.back), paint(sL.c, s.left), paint(sR.c, s.right)]); for (const x of [sF, sB, sL, sR]) x.t.needsUpdate = true; },
        colour(hex) { uniforms.uBase.value.set(hex); },
        reset() { controls.reset(); camera.position.copy(home); controls.autoRotate = !reduce; },
      };
      if (process.env.NODE_ENV !== "production") (window as unknown as { __h3d?: unknown }).__h3d = { camera, controls, wrap, box, THREE };
      setReady(true);
      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); controls.dispose();
        gltf.scene.traverse((o) => { const m = o as InstanceType<typeof THREE.Mesh>; if (m.isMesh) m.geometry.dispose(); });
        material.dispose(); normalMap?.dispose(); [sF, sB, sL, sR].forEach((x) => x.t.dispose());
        shadow.geometry.dispose(); (shadow.material as { dispose(): void }).dispose(); pmrem.dispose(); scene.environment?.dispose();
        renderer.dispose(); renderer.domElement.remove(); api.current = null;
      };
    })().catch((e) => { console.error("3D model", e); onFail?.(); });
    return () => { disposed = true; cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; colour and artwork update below
  }, []);

  useEffect(() => { api.current?.colour(garment); }, [ready, garment]);
  useEffect(() => {
    if (!ready || !logoSvg || !api.current) return;
    void api.current.paint(garmentSheets(M, { layers, name, ink, logoSvg, hrefs: assets?.hrefs, texts: assets?.texts }));
  }, [ready, logoSvg, layers, name, ink, assets, M]);

  return (
    <div className={className || "relative h-full w-full"}>
      <div ref={host} role="img" aria-label={label} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-neutral-500"><span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Loading the 3D view…</span></div>}
      {ready && hint && <span className="pointer-events-none absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium shadow-sm"><Hand className="size-3.5" aria-hidden="true" />Drag to turn · scroll or pinch to zoom</span>}
      <button type="button" onClick={() => api.current?.reset()} aria-label="Reset the 3D view" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 shadow-sm hover:bg-white"><RotateCcw className="size-4" /></button>
    </div>
  );
}
