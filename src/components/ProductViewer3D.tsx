"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface Colorway {
  id: string;
  name: string;
  hex: string;
  /** Deeper albedo used for the 3D leather so studio light lands on the true finish tone. */
  render: string;
}

export const COLORWAYS: Colorway[] = [
  { id: "cognac", name: "Saddle Cognac", hex: "#6B3A1E", render: "#4E2812" },
  { id: "obsidian", name: "Obsidian Black", hex: "#1B1B19", render: "#141413" },
  { id: "sand", name: "Savanna Sand", hex: "#B89B74", render: "#9E8059" },
  { id: "ochre", name: "Burnt Ochre", hex: "#B8532A", render: "#8E3A1C" },
];

interface Props {
  colorway: string;
  onReady?: () => void;
}

/* ------------------------------------------------------------------ */
/* Procedural textures (all generated on a canvas, no external assets)  */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface LeatherMaps {
  color: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
}

const leatherCache = new Map<string, LeatherMaps>();
let sharedHeight: Float32Array | null = null;
let sharedTone: Float32Array | null = null;
const TEX = 1024;

function buildPebbleFields() {
  if (sharedHeight && sharedTone) return;
  const size = TEX;
  const rand = mulberry32(1337);
  // Worley / cellular noise: pebble cells with soft domes and narrow creases
  const cells = 30;
  const cs = size / cells;
  const pts: { x: number; y: number; t: number }[] = [];
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      pts.push({ x: (i + 0.15 + rand() * 0.7) * cs, y: (j + 0.15 + rand() * 0.7) * cs, t: rand() });
    }
  }
  const at = (i: number, j: number) => pts[((j + cells) % cells) * cells + ((i + cells) % cells)];
  const h = new Float32Array(size * size);
  const tone = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const cj = Math.floor(y / cs);
    for (let x = 0; x < size; x++) {
      const ci = Math.floor(x / cs);
      let f1 = 1e9;
      let f2 = 1e9;
      let t1 = 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const p = at(ci + di, cj + dj);
          // wrap distances for seamless tiling
          let dx = Math.abs(p.x - x);
          let dy = Math.abs(p.y - y);
          dx = Math.min(dx, size - dx);
          dy = Math.min(dy, size - dy);
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) {
            f2 = f1;
            f1 = d;
            t1 = p.t;
          } else if (d < f2) {
            f2 = d;
          }
        }
      }
      const edge = (f2 - f1) / cs; // 0 at cell boundary
      const crease = Math.min(1, edge / 0.22);
      const dome = Math.pow(crease, 0.55);
      const fine = (rand() - 0.5) * 0.06;
      h[y * size + x] = dome + fine;
      tone[y * size + x] = t1;
    }
  }
  // gentle smoothing of fine noise
  const hs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          s += h[((y + dy + size) % size) * size + ((x + dx + size) % size)];
        }
      }
      hs[y * size + x] = h[y * size + x] * 0.5 + (s / 9) * 0.5;
    }
  }
  sharedHeight = hs;
  sharedTone = tone;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function makeCanvas() {
  const c = document.createElement("canvas");
  c.width = TEX;
  c.height = TEX;
  return c;
}

function leatherMaps(hex: string): LeatherMaps {
  const cached = leatherCache.get(hex);
  if (cached) return cached;
  buildPebbleFields();
  const size = TEX;
  const h = sharedHeight!;
  const tone = sharedTone!;
  const base = hexToRgb(hex);
  const lum = (base.r + base.g + base.b) / 3;
  const dark = lum < 50;

  const cc = makeCanvas();
  const cctx = cc.getContext("2d")!;
  const cimg = cctx.createImageData(size, size);
  const rc = makeCanvas();
  const rctx = rc.getContext("2d")!;
  const rimg = rctx.createImageData(size, size);
  const nc = makeCanvas();
  const nctx = nc.getContext("2d")!;
  const nimg = nctx.createImageData(size, size);

  const rand = mulberry32(99);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const hv = Math.max(0, Math.min(1.1, h[i]));
      // colour: creases slightly darker, pebble tops slightly lighter, per-cell tone variation
      const cellVar = (tone[i] - 0.5) * (dark ? 0.16 : 0.13);
      const shade = (0.78 + 0.26 * hv + cellVar) * (1 + (rand() - 0.5) * 0.03);
      const warm = (tone[i] - 0.5) * 10;
      const o = i * 4;
      cimg.data[o] = Math.max(0, Math.min(255, base.r * shade + warm));
      cimg.data[o + 1] = Math.max(0, Math.min(255, base.g * shade + warm * 0.5));
      cimg.data[o + 2] = Math.max(0, Math.min(255, base.b * shade));
      cimg.data[o + 3] = 255;
      // roughness: matte in creases, satin on pebble tops
      const rough = 255 * (0.82 - 0.26 * hv);
      rimg.data[o] = rimg.data[o + 1] = rimg.data[o + 2] = rough;
      rimg.data[o + 3] = 255;
      // normal from height gradient (Sobel-ish)
      const xl = h[y * size + ((x - 1 + size) % size)];
      const xr = h[y * size + ((x + 1) % size)];
      const yu = h[((y - 1 + size) % size) * size + x];
      const yd = h[((y + 1) % size) * size + x];
      const strength = 4.6;
      let nx = (xl - xr) * strength;
      let ny = (yd - yu) * strength; // canvas y down -> flip for GL
      const nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      nimg.data[o] = (nx * 0.5 + 0.5) * 255;
      nimg.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      nimg.data[o + 2] = (nz / len) * 0.5 * 255 + 127.5;
      nimg.data[o + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  nctx.putImageData(nimg, 0, 0);

  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const maps = { color: mk(cc, true), normal: mk(nc, false), rough: mk(rc, false) };
  leatherCache.set(hex, maps);
  return maps;
}

function brushedBrassRoughness(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6a6a6a";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(7);
  for (let i = 0; i < 2600; i++) {
    const y = rand() * size;
    const g = 70 + Math.floor(rand() * 90);
    ctx.strokeStyle = "rgba(" + g + "," + g + "," + g + "," + (0.25 + rand() * 0.4) + ")";
    ctx.lineWidth = 0.6 + rand() * 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (rand() - 0.5) * 3);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function monogramTexture(): THREE.CanvasTexture {
  const w = 512;
  const hh = 192;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = hh;
  const ctx = c.getContext("2d")!;
  // brushed brass base
  const grad = ctx.createLinearGradient(0, 0, w, hh);
  grad.addColorStop(0, "#d8b878");
  grad.addColorStop(0.5, "#c6a15b");
  grad.addColorStop(1, "#b08c4a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, hh);
  const rand = mulberry32(3);
  for (let i = 0; i < 900; i++) {
    const y = rand() * hh;
    ctx.strokeStyle = "rgba(255,240,200," + rand() * 0.12 + ")";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // engraved border
  ctx.strokeStyle = "rgba(70,48,18,0.75)";
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, w - 32, hh - 32);
  ctx.strokeStyle = "rgba(255,236,190,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, hh - 40);
  // engraved lettering with a light lower lip for depth
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "500 92px 'Playfair Display', Georgia, serif";
  const text = "K O R A";
  ctx.fillStyle = "rgba(255,238,196,0.55)";
  ctx.fillText(text, w / 2 + 2, hh / 2 + 8);
  ctx.fillStyle = "#4a3312";
  ctx.fillText(text, w / 2, hh / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function stoneTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#CFC5B4";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(21);
  for (let i = 0; i < 1400; i++) {
    const g = 150 + rand() * 70;
    ctx.fillStyle = "rgba(" + g + "," + (g - 6) + "," + (g - 16) + "," + (0.15 + rand() * 0.3) + ")";
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 2 + rand() * 14, 1 + rand() * 5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    const g = 90 + rand() * 40;
    ctx.fillStyle = "rgba(" + g + "," + (g - 8) + "," + (g - 20) + "," + (0.25 + rand() * 0.3) + ")";
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 0.8 + rand() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function contactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(0.45, "rgba(0,0,0,0.5)");
  g.addColorStop(0.8, "rgba(0,0,0,0.12)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/**
 * Re-project UVs in world units (box projection by dominant normal) so the leather
 * grain keeps a uniform scale on every face instead of stretching with 0..1 UVs.
 */
function boxProjectUVs(geo: THREE.BufferGeometry, unitsPerTile = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let u: number;
    let v: number;
    if (nz >= nx && nz >= ny) {
      u = x;
      v = y;
    } else if (nx >= ny) {
      u = z;
      v = y;
    } else {
      u = x;
      v = z;
    }
    uv[i * 2] = u / unitsPerTile;
    uv[i * 2 + 1] = v / unitsPerTile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Flat leather strap / panel with rounded corners and a soft bevel. */
function strapGeo(w: number, h: number, d: number, r: number) {
  const bevel = Math.min(d * 0.3, 0.012);
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth: Math.max(0.001, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.center();
  return boxProjectUVs(geo);
}

/** Leather carry handle: a flattened, curved tube following an arch in XY. */
function handleGeometry(halfSpan: number, rise: number, baseY: number, width: number, thick: number) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfSpan, baseY - 0.25, 0),
    new THREE.Vector3(-halfSpan, baseY + rise * 0.45, 0),
    new THREE.Vector3(-halfSpan * 0.82, baseY + rise * 0.92, 0),
    new THREE.Vector3(0, baseY + rise, 0),
    new THREE.Vector3(halfSpan * 0.82, baseY + rise * 0.92, 0),
    new THREE.Vector3(halfSpan, baseY + rise * 0.45, 0),
    new THREE.Vector3(halfSpan, baseY - 0.25, 0),
  ]);
  const tubular = 96;
  const radial = 20;
  const frames = curve.computeFrenetFrames(tubular, false);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= tubular; i++) {
    const u = i / tubular;
    const p = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const v = (j / radial) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      // superellipse-ish cross-section: flat strap with rounded edges
      const ex = Math.sign(cos) * Math.pow(Math.abs(cos), 0.55);
      const ey = Math.sign(sin) * Math.pow(Math.abs(sin), 0.8);
      const ox = (ex * width) / 2;
      const oy = (ey * thick) / 2;
      pos.push(p.x + ox * N.x + oy * B.x, p.y + ox * N.y + oy * B.y, p.z + ox * N.z + oy * B.z);
      uv.push(u * 6, (j / radial) * 1);
    }
  }
  for (let i = 1; i <= tubular; i++) {
    for (let j = 1; j <= radial; j++) {
      const a = (radial + 1) * (i - 1) + (j - 1);
      const b = (radial + 1) * i + (j - 1);
      const c = (radial + 1) * i + j;
      const d = (radial + 1) * (i - 1) + j;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function rbox(w: number, h: number, d: number, seg: number, r: number) {
  return boxProjectUVs(new RoundedBoxGeometry(w, h, d, seg, r));
}

export default function ProductViewer3D({ colorway, onReady }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const leatherTargets = useRef<{ mat: THREE.MeshPhysicalMaterial; shade: number; repeat: [number, number] }[]>([]);
  const colorwayRef = useRef(colorway);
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
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.cursor = "grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTex = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    // Three-point studio softbox lighting
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x1c1916, 0.35));
    const key = new THREE.DirectionalLight(0xfff0dc, 2.3);
    key.position.set(-4.2, 6.5, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xf4f0ea, 0.7);
    fill.position.set(4.5, 2.2, 5.5);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffd2a6, 2.0);
    rim.position.set(3.5, 4.5, -5);
    scene.add(rim);
    const top = new THREE.DirectionalLight(0xffffff, 0.5);
    top.position.set(0, 8, 0.5);
    scene.add(top);

    const turntable = new THREE.Group();
    scene.add(turntable);

    // Warm travertine gallery pedestal
    const stone = stoneTexture();
    const plinthMat = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.86, metalness: 0.0 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.68, 0.46, 128), plinthMat);
    plinth.position.y = -0.23;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    turntable.add(plinth);
    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.56, 0.01, 8, 160),
      new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: 0.32 })
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -0.005;
    turntable.add(plinthRing);

    // Soft radial contact shadow under the case
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.6),
      new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.7 })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.004;
    turntable.add(contact);

    // Floor shadow catcher
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({ opacity: 0.32 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.47;
    floor.receiveShadow = true;
    scene.add(floor);

    /* ---------------- materials ---------------- */
    const initial = COLORWAYS.find((c) => c.id === colorwayRef.current) ?? COLORWAYS[0];
    const brassRough = brushedBrassRoughness();
    const brass = new THREE.MeshPhysicalMaterial({
      color: 0xd0aa66,
      metalness: 1,
      roughness: 0.3,
      roughnessMap: brassRough,
      clearcoat: 0.15,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.25,
    });
    const brassDark = new THREE.MeshPhysicalMaterial({
      color: 0x9c7a42,
      metalness: 1,
      roughness: 0.42,
      roughnessMap: brassRough,
      envMapIntensity: 1.0,
    });
    const zipperTape = new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: 0.85 });
    const thread = new THREE.MeshStandardMaterial({ color: 0xdcc9a4, roughness: 0.8 });

    leatherTargets.current = [];
    const leatherMat = (shade: number, repeat: [number, number], normalScale = 0.9) => {
      const maps = leatherMaps(initial.render);
      const m = new THREE.MeshPhysicalMaterial({
        map: maps.color,
        normalMap: maps.normal,
        roughnessMap: maps.rough,
        roughness: 1.0,
        metalness: 0.0,
        clearcoat: 0.08,
        clearcoatRoughness: 0.6,
        sheen: 0.35,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color(0xffe2c4),
        envMapIntensity: 0.55,
      });
      m.normalScale.set(normalScale, normalScale);
      m.color.setScalar(shade);
      const cl = (t: THREE.CanvasTexture) => {
        const c = t.clone();
        c.wrapS = c.wrapT = THREE.RepeatWrapping;
        c.repeat.set(repeat[0], repeat[1]);
        c.needsUpdate = true;
        return c;
      };
      m.map = cl(maps.color);
      m.normalMap = cl(maps.normal);
      m.roughnessMap = cl(maps.rough);
      leatherTargets.current.push({ mat: m, shade, repeat });
      return m;
    };

    const leather = leatherMat(1.0, [0.62, 0.62]);
    const leatherTrim = leatherMat(0.86, [0.62, 0.62]); // straps, handles: slightly deeper tone
    const leatherEdge = leatherMat(0.74, [0.62, 0.62]); // piping / corner guards
    const leatherLining = leatherMat(0.62, [0.62, 0.62]);

    const obj = new THREE.Group();
    turntable.add(obj);

    const shadow = (m: THREE.Mesh) => {
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    /* ---------------- body ---------------- */
    // Structured weekender: rounded rectangular body, softly bevelled on every edge
    const W = 3.5; // width
    const H = 1.72; // height
    const D = 1.42; // depth
    const R = 0.3; // corner radius
    const baseY = 0.02;
    const cy = baseY + H / 2;

    const body = shadow(new THREE.Mesh(rbox(W, H, D, 8, R), leather));
    body.position.y = cy;
    obj.add(body);

    const front = D / 2;
    const back = -D / 2;

    // Zipper track recessed along the top, running over the rounded top edges onto the sides
    const zipY = baseY + H - 0.2;
    const zipTape = new THREE.Mesh(new THREE.BoxGeometry(W - R * 0.6, 0.05, D + 0.012), zipperTape);
    zipTape.position.y = zipY;
    obj.add(zipTape);
    // brass teeth: small instanced blocks along the front and back lip of the zipper
    const toothGeo = new THREE.BoxGeometry(0.022, 0.036, 0.022);
    const teethCount = 70;
    const teeth = new THREE.InstancedMesh(toothGeo, brass, teethCount * 2);
    const mtx = new THREE.Matrix4();
    let ti = 0;
    for (let i = 0; i < teethCount; i++) {
      const x = -W / 2 + R * 0.45 + (i / (teethCount - 1)) * (W - R * 0.9);
      for (const zz of [front + 0.012, back - 0.012]) {
        mtx.makeTranslation(x, zipY, zz);
        teeth.setMatrixAt(ti++, mtx);
      }
    }
    teeth.castShadow = true;
    obj.add(teeth);
    // zipper slider + leather pull tab near the right
    const sliderX = W * 0.27;
    const slider = shadow(new THREE.Mesh(rbox(0.13, 0.1, 0.07, 3, 0.02), brass));
    slider.position.set(sliderX, zipY, front + 0.035);
    obj.add(slider);
    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 24), brass);
    pullRing.position.set(sliderX, zipY - 0.1, front + 0.04);
    obj.add(pullRing);
    const pull = shadow(new THREE.Mesh(strapGeo(0.1, 0.3, 0.035, 0.035), leatherTrim));
    pull.position.set(sliderX, zipY - 0.29, front + 0.035);
    obj.add(pull);

    /* ---------------- stitching ---------------- */
    const stitchGeo = new THREE.BoxGeometry(0.042, 0.0085, 0.009);
    const stitches: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const addStitch = (x: number, y: number, z: number, angle = 0, axis: "z" | "x" = "z") => {
      q.setFromAxisAngle(axis === "z" ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), angle);
      stitches.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, one));
    };
    const line = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z: number,
      step = 0.085
    ) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(1, Math.round(len / step));
      const ang = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        addStitch(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, ang);
      }
    };

    // Front & back panel saddle-stitching: perimeter inset, following rounded corners
    const inset = 0.11;
    const stitchFace = (z: number) => {
      const x0 = -W / 2 + inset;
      const x1 = W / 2 - inset;
      const y0 = baseY + inset;
      const y1 = baseY + H - inset;
      const rr = Math.max(0.05, R - inset * 0.6);
      line(x0 + rr, y0, x1 - rr, y0, z);
      line(x0 + rr, y1, x1 - rr, y1, z);
      line(x0, y0 + rr, x0, y1 - rr, z);
      line(x1, y0 + rr, x1, y1 - rr, z);
      // corner arcs
      const arc = (cx: number, cyy: number, a0: number, a1: number) => {
        const n = 5;
        for (let i = 0; i <= n; i++) {
          const a = a0 + ((a1 - a0) * i) / n;
          addStitch(cx + Math.cos(a) * rr, cyy + Math.sin(a) * rr, z, a + Math.PI / 2);
        }
      };
      arc(x1 - rr, y0 + rr, -Math.PI / 2, 0);
      arc(x1 - rr, y1 - rr, 0, Math.PI / 2);
      arc(x0 + rr, y1 - rr, Math.PI / 2, Math.PI);
      arc(x0 + rr, y0 + rr, Math.PI, Math.PI * 1.5);
    };
    stitchFace(front + 0.006);
    stitchFace(back - 0.006);

    /* ---------------- front luggage strap + buckle ---------------- */
    const strapW = 0.24;
    const vStrap = shadow(new THREE.Mesh(strapGeo(strapW, H + 0.05, 0.045, 0.03), leatherTrim));
    vStrap.position.set(0, cy - 0.02, front + 0.02);
    obj.add(vStrap);
    // strap continues over the top (front half)
    const topStrap = shadow(new THREE.Mesh(strapGeo(strapW, D / 2 + 0.1, 0.04, 0.02), leatherTrim));
    topStrap.rotation.x = Math.PI / 2;
    topStrap.position.set(0, baseY + H + 0.018, D / 4);
    obj.add(topStrap);
    for (const sx of [-1, 1]) {
      line(sx * (strapW / 2 - 0.04), baseY + 0.16, sx * (strapW / 2 - 0.04), baseY + H - 0.14, front + 0.046, 0.08);
    }
    // buckle
    const buckleY = baseY + H * 0.36;
    const buckle = new THREE.Mesh(rbox(0.3, 0.24, 0.035, 3, 0.05), brass);
    buckle.position.set(0, buckleY, front + 0.05);
    obj.add(buckle);
    const buckleHole = new THREE.Mesh(rbox(0.22, 0.16, 0.04, 3, 0.035), leather);
    buckleHole.position.set(0, buckleY, front + 0.052);
    obj.add(buckleHole);
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.13, 0.018), brass);
    prong.position.set(0, buckleY + 0.02, front + 0.075);
    obj.add(prong);
    const keeper = shadow(new THREE.Mesh(strapGeo(strapW + 0.06, 0.07, 0.035, 0.012), leatherEdge));
    keeper.position.set(0, buckleY - 0.24, front + 0.05);
    obj.add(keeper);

    /* ---------------- horizontal luggage band ---------------- */
    const bandY = baseY + H * 0.62;
    for (const zz of [front + 0.012, back - 0.012]) {
      const band = shadow(new THREE.Mesh(strapGeo(W - 0.5, 0.13, 0.03, 0.02), leatherTrim));
      band.position.set(0, bandY, zz);
      obj.add(band);
    }
    // band wraps around the sides
    for (const sx of [-1, 1]) {
      const side = shadow(new THREE.Mesh(strapGeo(D - 0.3, 0.13, 0.03, 0.02), leatherTrim));
      side.rotation.y = Math.PI / 2;
      side.position.set(sx * (W / 2 + 0.012), bandY, 0);
      obj.add(side);
    }

    /* ---------------- handles ---------------- */
    const handleBaseY = baseY + H;
    for (const zz of [front - 0.3, back + 0.3]) {
      const handle = shadow(new THREE.Mesh(handleGeometry(0.66, 0.78, handleBaseY, 0.19, 0.075), leatherTrim));
      handle.position.z = zz;
      obj.add(handle);
      // edge stitching on the handle
      for (const sx of [-1, 1]) {
        for (const sxx of [-1, 1]) {
          const st = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), thread);
          st.position.set(sxx * 0.66, handleBaseY - 0.02, zz + sx * 0.0);
          // (small tack at the base of the handle)
          obj.add(st);
        }
      }
      for (const sx of [-1, 1]) {
        // handle tab + brass rivets on the front/back face
        const faceZ = zz > 0 ? front : back;
        const dir = zz > 0 ? 1 : -1;
        const tab = shadow(new THREE.Mesh(strapGeo(0.3, 0.42, 0.04, 0.06), leatherTrim));
        tab.position.set(sx * 0.66, handleBaseY - 0.2, faceZ + dir * 0.02);
        obj.add(tab);
        for (const ry of [handleBaseY - 0.1, handleBaseY - 0.32]) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass);
          rivet.rotation.x = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          rivet.position.set(sx * 0.66, ry, faceZ + dir * 0.042);
          obj.add(rivet);
        }
        // tab stitching
        for (const sxx of [-1, 1]) {
          line(sx * 0.66 + sxx * 0.11, handleBaseY - 0.04, sx * 0.66 + sxx * 0.11, handleBaseY - 0.37, faceZ + dir * 0.044, 0.07);
        }
      }
    }
    // rolled grip wrap joining the two handles at the top
    const grip = shadow(new THREE.Mesh(rbox(0.62, 0.17, 0.72, 6, 0.08), leatherEdge));
    grip.position.set(0, handleBaseY + 0.78 - 0.02, 0);
    obj.add(grip);
    for (const sx of [-1, 1]) {
      const band = new THREE.Mesh(rbox(0.035, 0.185, 0.735, 4, 0.08), leatherTrim);
      band.position.set(sx * 0.26, handleBaseY + 0.76, 0);
      obj.add(band);
    }

    /* ---------------- side D-rings + shoulder strap clips ---------------- */
    for (const sx of [-1, 1]) {
      const tab = shadow(new THREE.Mesh(strapGeo(0.2, 0.34, 0.035, 0.04), leatherTrim));
      tab.rotation.y = Math.PI / 2;
      tab.position.set(sx * (W / 2 + 0.012), baseY + H * 0.66, 0);
      obj.add(tab);
      const d = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 10, 32, Math.PI), brass);
      d.rotation.y = Math.PI / 2;
      d.rotation.z = Math.PI;
      d.position.set(sx * (W / 2 + 0.035), baseY + H * 0.56, 0);
      obj.add(d);
      const dbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), brass);
      dbar.rotation.x = Math.PI / 2;
      dbar.position.set(sx * (W / 2 + 0.035), baseY + H * 0.56, 0);
      obj.add(dbar);
      const clip = new THREE.Mesh(rbox(0.07, 0.2, 0.1, 3, 0.025), brass);
      clip.position.set(sx * (W / 2 + 0.07), baseY + H * 0.4, 0);
      obj.add(clip);
    }

    /* ---------------- leather corner guards ---------------- */
    for (const sx of [-1, 1]) {
      const guard = shadow(new THREE.Mesh(rbox(0.5, 0.2, D + 0.025, 6, 0.085), leatherEdge));
      guard.position.set(sx * (W / 2 - 0.22), baseY + 0.07, 0);
      obj.add(guard);
      for (const zz of [front + 0.035, back - 0.035]) {
        for (const rx of [-0.1, 0.1]) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass);
          rivet.rotation.x = zz > 0 ? Math.PI / 2 : -Math.PI / 2;
          rivet.position.set(sx * (W / 2 - 0.2) + rx, baseY + 0.17, zz);
          obj.add(rivet);
        }
      }
    }
    // brass feet underneath
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.035, 20), brassDark);
        foot.position.set(sx * (W / 2 - 0.45), baseY - 0.005, sz * (D / 2 - 0.3));
        obj.add(foot);
      }
    }

    /* ---------------- brass KORA monogram plate ---------------- */
    const plate = new THREE.Mesh(rbox(0.62, 0.24, 0.025, 3, 0.03), brass);
    plate.position.set(W * 0.27, baseY + H * 0.3, front + 0.012);
    obj.add(plate);
    const mono = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.225),
      new THREE.MeshPhysicalMaterial({ map: monogramTexture(), metalness: 0.85, roughness: 0.36, envMapIntensity: 1.1 })
    );
    mono.position.set(W * 0.27, baseY + H * 0.3, front + 0.026);
    obj.add(mono);
    for (const sx of [-1, 1]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12), brassDark);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(W * 0.27 + sx * 0.27, baseY + H * 0.3, front + 0.028);
      obj.add(screw);
    }

    // Build instanced stitches
    const stitchMesh = new THREE.InstancedMesh(stitchGeo, thread, stitches.length);
    stitches.forEach((m, i) => stitchMesh.setMatrixAt(i, m));
    stitchMesh.instanceMatrix.needsUpdate = true;
    obj.add(stitchMesh);

    /* ---------------- interaction ---------------- */
    let rotY = -0.5;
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
      // On wide desktop panels the canvas is taller than a laptop viewport, so lift the
      // composition to keep the case, handles and plinth in frame.
      // The desktop 3D panel is itself portrait-shaped but taller than a laptop viewport.
      const lift = w >= 500 && h > 600 ? 0.5 : 0;
      camera.position.set(0, (portrait ? 2.9 : 2.5) - lift, portrait ? 11.2 : 9.4);
      camera.lookAt(0, (portrait ? 0.95 : 0.95) - lift, 0);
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
      if (!dragging && now - idleSince > 1800) targetRotY += dt * 0.22;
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
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) geos.add(m.geometry);
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((mm) => mats.add(mm));
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      leatherTargets.current = [];
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    colorwayRef.current = colorway;
    if (!loaded) return;
    const cw = COLORWAYS.find((c) => c.id === colorway) ?? COLORWAYS[0];
    const maps = leatherMaps(cw.render);
    for (const t of leatherTargets.current) {
      t.mat.map = maps.color;
      t.mat.normalMap = maps.normal;
      t.mat.roughnessMap = maps.rough;
      t.mat.needsUpdate = true;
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
