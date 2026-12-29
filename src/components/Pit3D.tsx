import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BLOCKS, EXCS, META, START, ZONE_COLORS, type Block } from '../data/ore';

const FE_STOPS: [number, number, number][] = [
  [77, 127, 214],   // низкое Fe
  [83, 181, 107],   // средне
  [230, 195, 74],   // выше
  [208, 83, 47],    // богатая руда
];

function feColor(fe: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, (fe - 30.5) / (35.5 - 30.5)));
  const x = t * (FE_STOPS.length - 1);
  const i = Math.min(FE_STOPS.length - 2, Math.floor(x));
  const f = x - i;
  const a = FE_STOPS[i], b = FE_STOPS[i + 1];
  return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
}

const EXC_PALETTE = ['#2f6fed', '#18a999', '#7a5af8', '#e08a1e', '#c0392b', '#2c7a4b', '#8d6e63'];

function labelSprite(text: string, color: string) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 48;
  const g = c.getContext('2d')!;
  g.font = '600 20px Onest, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 5;
  g.strokeStyle = '#fafaf9';
  g.strokeText(text, 80, 30);
  g.fillStyle = color;
  g.fillText(text, 80, 30);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(7, 2.1, 1);
  return sp;
}

export type Pit3DProps = { day: number; mode: 'fe' | 'exc'; height?: number; onPick?: (b: Block | null) => void };

export function Pit3D({ day, mode, height = 540, onPick }: Pit3DProps) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const tick = useRef(0);
  const state = useRef<{ scene?: THREE.Scene; cam?: THREE.PerspectiveCamera; renderer?: THREE.WebGLRenderer; controls?: OrbitControls; mesh?: THREE.InstancedMesh; blocks?: Block[]; center?: { x: number; y: number }; S?: number; Sv?: number; zMid?: number; raf?: number }>({});

  useEffect(() => {
    const el = box.current, canvas = cv.current;
    if (!el || !canvas) return;
    const W = el.clientWidth, H = el.clientHeight || height;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor('#fafaf9');

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 2000);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const b of BLOCKS) { minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x); minY = Math.min(minY, b.y); maxY = Math.max(maxY, b.y); minZ = Math.min(minZ, b.z0); maxZ = Math.max(maxZ, b.z1); }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const S = 64 / Math.max(maxX - minX, maxY - minY);
    const Sv = S * 3.0;
    const zMid = (minZ + maxZ) / 2;
    state.current.center = { x: cx, y: cy }; state.current.S = S; state.current.Sv = Sv; state.current.zMid = zMid;
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(30, 80, 40);
    scene.add(dir);

    // контуры и дороги
    const lineMat = new THREE.LineBasicMaterial({ color: 0xb5ada0, transparent: true, opacity: 0.55 });
    for (const c of META.contoursData) {
      const pts = c.pts.map(([x, y]) => new THREE.Vector3((x - cx) * S, (maxZ - zMid) * Sv, (y - cy) * S));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.LineLoop(geo, lineMat));
    }
    const roadMat = new THREE.LineBasicMaterial({ color: 0x8d8475, transparent: true, opacity: 0.32 });
    for (const r of META.roads) {
      if (!r.pts || r.pts.length < 2) continue;
      const pts = r.pts.map(([x, y]) => new THREE.Vector3((x - cx) * S, (maxZ - zMid) * Sv + 0.02, (y - cy) * S));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.Line(geo, roadMat));
    }

    // блоки
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({});
    const mesh = new THREE.InstancedMesh(geo, mat, BLOCKS.length);
    const dummy = new THREE.Object3D();
    const zSpan: number[] = [];
    for (let i = 0; i < BLOCKS.length; i++) {
      const b = BLOCKS[i];
      const h = Math.max(1, b.z1 - b.z0);
      zSpan.push(h);
      dummy.position.set((b.x - cx) * S, (b.z0 + h / 2 - zMid) * Sv, (b.y - cy) * S);
      dummy.scale.set(10 * S * 0.98, h * Sv * 0.98, 10 * S * 0.98);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    state.current.blocks = BLOCKS;

    // экскаваторы
    const excNames = EXCS.map((e) => e.name);
    for (const name of excNames) {
      const p = START[name];
      if (!p) continue;
      const color = EXC_PALETTE[excNames.indexOf(name) % EXC_PALETTE.length];
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 4), new THREE.MeshLambertMaterial({ color }));
      cone.position.set((p.x - cx) * S, (p.z - zMid) * Sv + 1.4, (p.y - cy) * S);
      cone.rotation.y = Math.PI / 4;
      scene.add(cone);
      const sp = labelSprite(name, '#3d3a35');
      sp.position.set((p.x - cx) * S, (p.z - zMid) * Sv + 3.6, (p.y - cy) * S);
      scene.add(sp);
    }

    cam.position.set(0, 40, 52);
    cam.lookAt(0, -2, 0);
    const controls = new OrbitControls(cam, canvas);
    controls.target.set(0, -2, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.update();

    state.current = { ...state.current, scene, cam, renderer, controls, mesh,
      raf: requestAnimationFrame(function loop() {
        controls.update();
        renderer.render(scene, cam);
        state.current.raf = requestAnimationFrame(loop);
      }) };

    return () => {
      if (state.current.raf) cancelAnimationFrame(state.current.raf);
      controls.dispose();
      renderer.dispose();
      geo.dispose(); mat.dispose();
    };
  }, []);

  // перекраска при смене дня/режима
  useEffect(() => {
    const st = state.current;
    const mesh = st.mesh;
    const blocks = st.blocks;
    if (!mesh || !blocks) return;
    const c = new THREE.Color();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const mined = Math.floor(b.st) < day;
      const rgb = mode === 'fe' ? feColor(b.fe) : (() => { const hex = EXC_PALETTE[EXCS.findIndex((e) => e.name === b.exc) % EXC_PALETTE.length] || '#888'; const k = parseInt(hex.slice(1), 16); return [(k >> 16) & 255, (k >> 8) & 255, k & 255]; })();
      if (mined) c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
      else {
        const l = 0.86 + (b.fe - 31) * 0.006;
        c.setRGB(Math.min(0.95, l + 0.02), Math.min(0.95, l + 0.01), Math.min(0.92, l - 0.03));
      }
      mesh.setColorAt(i, c);
    }
    mesh.instanceColor!.needsUpdate = true;
    tick.current++;
  }, [day, mode]);

  // клик по блоку
  useEffect(() => {
    const canvas = cv.current;
    if (!canvas || !onPick) return;
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onClick = (e: MouseEvent) => {
      const st = state.current;
      if (!st.mesh || !st.cam || !st.blocks || !st.center || !st.S || !st.Sv || !st.zMid) return;
      const r = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(mouse, st.cam);
      const hit = ray.intersectObject(st.mesh, false)[0];
      if (hit && hit.instanceId !== undefined) onPick(st.blocks[hit.instanceId]);
      else onPick(null);
    };
    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [onPick]);

  return (
    <div ref={box} style={{ position: 'relative', height, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--color-line)', background: '#fafaf9' }}>
      <canvas ref={cv} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
