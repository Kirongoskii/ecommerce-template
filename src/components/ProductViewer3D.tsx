"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface Colorway {
  id: string;
  name: string;
  hex: string;
}

export const COLORWAYS: Colorway[] = [
  { id: "cognac", name: "Saddle Cognac", hex: "#6B3A1E" },
  { id: "obsidian", name: "Obsidian Black", hex: "#1B1B19" },
  { id: "sand", name: "Savanna Sand", hex: "#B89B74" },
  { id: "ochre", name: "Burnt Ochre", hex: "#B8532A" },
];

interface Props {
  colorway: string;
  onReady?: () => void;
}

function leatherTexture(hex: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = "#000";
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.arc(x, y, 1 + Math.random() * 2.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stoneTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#D9D1C3";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const g = 170 + Math.random() * 60;
    ctx.fillStyle = "rgba(" + g + "," + (g - 6) + "," + (g - 16) + "," + (0.15 + Math.random() * 0.3) + ")";
    ctx.beginPath();
    ctx.ellipse(Math.random() * size, Math.random() * size, 2 + Math.random() * 14, 1 + Math.random() * 5, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = "rgba(120,108,92," + (0.08 + Math.random() * 0.12) + ")";
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * size;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + (Math.random() - 0.5) * 40, size * 0.7, y + (Math.random() - 0.5) * 40, size, y + (Math.random() - 0.5) * 20);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundedBox(w: number, h: number, d: number, r: number, bevel: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 12,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export default function ProductViewer3D({ colorway, onReady }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const leatherMats = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.cursor = "grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    // Studio lighting
    scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2a2622, 0.75));
    const key = new THREE.DirectionalLight(0xfff1de, 2.6);
    key.position.set(-4.5, 7, 5);
    key.intensity = 2.2;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffd9b8, 1.3);
    rim.position.set(5, 3, -4);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(3, 1.5, 6);
    scene.add(fill);

    const turntable = new THREE.Group();
    scene.add(turntable);

    // Plinth
    const stone = stoneTexture();
    const plinthMat = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.82, metalness: 0.02 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.42, 96), plinthMat);
    plinth.position.y = -0.21;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    turntable.add(plinth);
    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.36, 0.012, 8, 128),
      new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.9, roughness: 0.3 })
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.0;
    turntable.add(plinthRing);

    // Floor shadow catcher
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({ opacity: 0.28 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.43;
    floor.receiveShadow = true;
    scene.add(floor);

    const initial = COLORWAYS.find((c) => c.id === colorway) ?? COLORWAYS[0];
    const leather = new THREE.MeshPhysicalMaterial({
      map: leatherTexture(initial.hex),
      roughness: 0.48,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
      sheen: 0.6,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xffffff),
    });
    const leatherDark = leather.clone();
    leatherMats.current = [leather, leatherDark];
    const brass = new THREE.MeshStandardMaterial({ color: 0xc6a15b, metalness: 1, roughness: 0.24 });
    const stitch = new THREE.MeshStandardMaterial({ color: 0xe9dcc4, roughness: 0.8 });

    const obj = new THREE.Group();
    turntable.add(obj);

    // Case body
    const bodyW = 3.1;
    const bodyH = 1.55;
    const bodyD = 1.35;
    const body = new THREE.Mesh(roundedBox(bodyW, bodyH, bodyD, 0.16, 0.05), leather);
    body.position.y = bodyH / 2 + 0.02;
    body.castShadow = true;
    body.receiveShadow = true;
    obj.add(body);

    // Lid seam line
    const seam = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.012, 0.018, bodyD + 0.012), new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }));
    seam.position.y = bodyH * 0.62;
    obj.add(seam);

    // Front flap strap
    const strap = new THREE.Mesh(roundedBox(0.34, bodyH * 0.78, 0.05, 0.04, 0.01), leatherDark);
    strap.position.set(0, bodyH * 0.58, bodyD / 2 + 0.035);
    strap.castShadow = true;
    obj.add(strap);
    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 12, 32), brass);
    buckle.position.set(0, bodyH * 0.42, bodyD / 2 + 0.08);
    obj.add(buckle);
    const buckleBar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), brass);
    buckleBar.position.copy(buckle.position);
    obj.add(buckleBar);

    // Corner caps
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(roundedBox(0.42, 0.3, bodyD + 0.06, 0.06, 0.015), brass);
      cap.position.set(sx * (bodyW / 2 - 0.2), 0.2, 0);
      obj.add(cap);
    }

    // Handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, bodyH + 0.02, 0),
      new THREE.Vector3(-0.55, bodyH + 0.62, 0),
      new THREE.Vector3(0, bodyH + 0.78, 0),
      new THREE.Vector3(0.55, bodyH + 0.62, 0),
      new THREE.Vector3(0.62, bodyH + 0.02, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 48, 0.065, 14, false), leatherDark);
    handle.castShadow = true;
    obj.add(handle);
    for (const sx of [-1, 1]) {
      const tab = new THREE.Mesh(roundedBox(0.26, 0.34, 0.06, 0.04, 0.01), leatherDark);
      tab.position.set(sx * 0.62, bodyH - 0.12, 0.0);
      obj.add(tab);
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), brass);
      rivet.position.set(sx * 0.62, bodyH - 0.2, 0.04);
      obj.add(rivet);
      const rivetB = rivet.clone();
      rivetB.position.z = -0.04;
      obj.add(rivetB);
    }

    // Stitching dots along front edges
    const dotGeo = new THREE.SphereGeometry(0.012, 6, 6);
    for (let i = 0; i <= 30; i++) {
      const x = -bodyW / 2 + 0.12 + (i / 30) * (bodyW - 0.24);
      for (const yy of [0.12, bodyH - 0.08]) {
        const dot = new THREE.Mesh(dotGeo, stitch);
        dot.position.set(x, yy, bodyD / 2 + 0.045);
        obj.add(dot);
      }
    }

    // Side brass D-rings + small valet tray accent beside case
    for (const sx of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 28), brass);
      ring.position.set(sx * (bodyW / 2 + 0.04), bodyH * 0.55, 0);
      ring.rotation.y = Math.PI / 2;
      obj.add(ring);
    }

    // Orbit controls (manual)
    let rotY = -0.55;
    let rotX = 0.0;
    let targetRotY = rotY;
    let targetRotX = rotX;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let idleSince = performance.now();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.008;
      targetRotX = Math.max(-0.25, Math.min(0.45, targetRotX + dy * 0.004));
      idleSince = performance.now();
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      renderer.domElement.style.cursor = "grab";
      idleSince = performance.now();
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", onUp);

    const resize = () => {
      const w = mount.clientWidth || 600;
      const h = mount.clientHeight || 480;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const portrait = w / h < 0.9;
      camera.position.set(0, portrait ? 2.6 : 2.25, portrait ? 9.6 : 8.2);
      camera.lookAt(0, 0.75, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let raf = 0;
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Animations always play (also under prefers-reduced-motion)
      if (!dragging && now - idleSince > 1800) targetRotY += dt * 0.28;
      rotY += (targetRotY - rotY) * Math.min(1, dt * 6);
      rotX += (targetRotX - rotX) * Math.min(1, dt * 6);
      turntable.rotation.y = rotY;
      obj.rotation.x = rotX;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    setLoaded(true);
    onReady?.();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", onUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      leatherMats.current = [];
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cw = COLORWAYS.find((c) => c.id === colorway) ?? COLORWAYS[0];
    for (const m of leatherMats.current) {
      const old = m.map;
      m.map = leatherTexture(cw.hex);
      m.needsUpdate = true;
      old?.dispose();
    }
  }, [colorway, loaded]);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#1a1917]">
        <img src="/images/product-desk.webp" alt="Rift Valet & Travel Case" className="h-full w-full object-cover opacity-90" />
      </div>
    );
  }

  return <div ref={mountRef} className="relative h-full w-full" aria-label="Interactive 3D Rift Valet & Travel Case" role="img" />;
}
