'use client';
// Episode 3: a real 3D office at night. One small shader lights everything from a list of tube lights, so each
// tube can be switched on its own (they walk down the corridor), reflect in the floor tiles, and die.
// Three places stand far apart in the same world: the corridor (x 0), the office (x 100), and the lift, whose
// doors open onto the corridor. After the lift, the corridor is the sixth floor: burnt.
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENES } from '@/data/stories/last-passenger';
import { LENS_FRAG, LENS_VERT } from '@/lib/three/shaders';
import { texture } from '@/lib/three/textures';
import { handTexture } from '@/components/scenes/Part2Layers';
import { clamp, lerp, range, smooth } from '@/lib/animation/director';
import { events, live, store } from '@/lib/store';
import { translate } from '@/data/translations';

THREE.ColorManagement.enabled = false;
const N = 12, LEN = 46, W = 2.7, H = 2.75, OX = 100;
const HER = '/assets/part3/p3-other-figure.webp', HANG = '/assets/episode3/ns-hanging.webp', FACE = (i: number) => `/assets/episode3/ns-meera-${i}.webp`;

/* ---------- lights shared by every surface ---------- */
const corridorPos = Array.from({ length: N }, (_, i) => new THREE.Vector3(0, H - .07, i < 11 ? -2.4 - i * 4.1 : 50));
const officePos = Array.from({ length: N }, (_, i) => new THREE.Vector3(OX + (i % 3 - 1) * 4.4, H - .07, -1.6 - Math.floor(i / 3) * 3.6));
const mk = (pos: THREE.Vector3[]) => ({
  uL: { value: new Array(N).fill(0) as number[] }, uLP: { value: pos }, uAmb: { value: .03 }, uBurn: { value: 0 }, uFog: { value: .0016 },
  uTorch: { value: 0 }, uTP: { value: new THREE.Vector3() }, uTD: { value: new THREE.Vector3(0, 0, -1) },
  // two loose lamps: monitor glow, lift lamp, red emergency light
  uXP: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uXC: { value: [new THREE.Vector3(), new THREE.Vector3()] },
});
type Lights = ReturnType<typeof mk>;

const VERT = 'varying vec3 vW; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = /* glsl */ `
uniform float uL[${N}]; uniform vec3 uLP[${N}]; uniform float uAmb, uBurn, uFog, uTorch, uOp; uniform vec3 uTP, uTD, uXP[2], uXC[2], uTint; uniform sampler2D uMap; uniform float uScale; uniform int uKind;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 n = normalize(vN), a = abs(n), v = normalize(vW - cameraPosition); if (dot(n, v) > 0.) n = -n;
  vec2 p = a.y > .5 ? vW.xz : a.x > .5 ? vW.zy : vW.xy;
  vec4 tx = uKind == 4 ? texture2D(uMap, vUv) : texture2D(uMap, p * uScale);
  if (tx.a * uOp < .06) discard;
  vec3 c = tx.rgb * uTint;
  // old Indian office walls: oil paint to the waist, a dark line, distemper above
  if (uKind == 1) { c *= vW.y < 1.12 ? vec3(.44, .56, .53) : vec3(.86, .83, .73); c *= 1. - .55 * smoothstep(.03, .0, abs(vW.y - 1.12)); c *= .78 + .22 * smoothstep(0., .5, vW.y); }
  float soot = ns(p * 1.3) * .55 + ns(p * 4.7) * .3 + ns(p * 13.) * .15;
  if (uKind != 4) c *= mix(1., .13 + .6 * smoothstep(.35, .85, soot + (a.y > .5 ? 0. : -vW.y * .12)), uBurn);
  vec3 L = vec3(uAmb) * vec3(.75, .85, 1.);
  for (int i = 0; i < ${N}; i++) { vec3 lp = uLP[i]; lp.x += clamp(vW.x - lp.x, -.6, .6); vec3 d = lp - vW; float r2 = dot(d, d); L += uL[i] * vec3(.9, 1., .93) * (max(dot(n, d) / sqrt(r2), 0.) * .85 + .15) * 1.25 / (r2 * .42 + .55); }
  for (int i = 0; i < 2; i++) { vec3 d = uXP[i] - vW; float r2 = dot(d, d); L += uXC[i] * (max(dot(n, d) / sqrt(r2), 0.) * .85 + .15) / (r2 * .8 + .25); }
  vec3 td = vW - uTP; float tl = length(td); td /= tl; float cone = smoothstep(.86, .985, dot(td, uTD)); L += uTorch * cone * vec3(1., .95, .84) * (max(dot(n, -td), 0.) * .8 + .2) * 1.9 / (tl * tl * .13 + .7);
  vec3 col = c * L;
  // the tubes, mirrored in the tiles
  if (uKind == 2 || uKind == 3) { vec3 R = reflect(v, n); float gl = ns(p * 9.) * .5 + ns(p * 31.) * .5; float s = 0.;
    if (R.y > .02) { vec3 hp = vW + R * ((2.68 - vW.y) / R.y); for (int i = 0; i < ${N}; i++) { float dz = (hp.z - uLP[i].z) / (.16 + gl * .35), dx = max(abs(hp.x - uLP[i].x) - .6, 0.) / .3; s += uL[i] * exp(-dz*dz - dx*dx); } }
    float fr = .1 + .6 * pow(1. - max(dot(-v, n), 0.), 3.); col += s * fr * (uKind == 2 ? .75 : .4) * (1. - uBurn * .8) * vec3(.88, 1., .94); }
  float dist = length(vW - cameraPosition); col = mix(col, vec3(.012, .016, .02), 1. - exp(-dist * dist * uFog));
  gl_FragColor = vec4(col + (h(gl_FragCoord.xy) - .5) / 255., tx.a * uOp);
}`;

/* ---------- textures, drawn once ---------- */
function cv(w: number, h: number, f: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const speck = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .6 ? '30,28,24' : '255,250,240'},${Math.random() * a})`; const s = 1 + Math.random() * 2.5; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
const tiles = () => cv(512, 512, (g) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const k = 196 + Math.random() * 14; g.fillStyle = `rgb(${k},${k - 5},${k - 20})`; g.fillRect(i * 256, j * 256, 256, 256); } speck(g, 512, 512, 2600, .13); g.strokeStyle = '#6d675a'; g.lineWidth = 5; for (const p of [0, 256, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); } });
const plaster = () => cv(256, 256, (g) => { g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 3400, .1); for (let i = 0; i < 9; i++) { const r = g.createRadialGradient(0, 0, 0, 0, 0, 40); r.addColorStop(0, 'rgba(70,62,48,.11)'); r.addColorStop(1, 'rgba(70,62,48,0)'); g.save(); g.translate(Math.random() * 256, Math.random() * 256); g.scale(1, 1.8); g.fillStyle = r; g.fillRect(-40, -40, 80, 80); g.restore(); } });
const white = () => cv(4, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); });
/** what is on every screen: a report, never finished */
const sheet = () => cv(512, 300, (g) => { g.fillStyle = '#b9cdd2'; g.fillRect(0, 0, 512, 300); g.fillStyle = '#3f6470'; g.fillRect(0, 0, 512, 22); g.strokeStyle = 'rgba(60,90,100,.35)'; for (let y = 40; y < 300; y += 18) { g.strokeRect(0, y, 512, 18); for (let x = 0; x < 7; x++) { g.fillStyle = 'rgba(30,50,58,.75)'; if (Math.random() < .82) g.fillRect(8 + x * 73, y + 6, 14 + Math.random() * 42, 6); } } for (let x = 0; x < 512; x += 73) g.strokeRect(x, 22, 73, 278); });
const garland = () => cv(256, 256, (g) => { g.clearRect(0, 0, 256, 256); for (let i = 0; i <= 46; i++) { const u = i / 46, x = 22 + u * 212, y = 14 + Math.sin(u * Math.PI) * 218; for (let k = 0; k < 7; k++) { g.fillStyle = `hsl(${26 + Math.random() * 16},${84 + Math.random() * 12}%,${36 + Math.random() * 20}%)`; g.beginPath(); g.arc(x + (Math.random() - .5) * 13, y + (Math.random() - .5) * 13, 5.5, 0, 7); g.fill(); } } });
const plate = (text: string, big = false) => cv(512, big ? 512 : 128, (g) => { const s = getComputedStyle(document.body); const fam = ['--font-display', '--font-guj-serif', '--font-deva-serif'].map((v) => s.getPropertyValue(v)).filter(Boolean).join(',') || 'serif'; g.fillStyle = big ? '#17130f' : '#8d7a4a'; g.fillRect(0, 0, 512, 512); g.fillStyle = big ? '#d8c9a6' : '#1b1408'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = big ? 118 : 60; do { g.font = `600 ${z}px ${fam}`; z -= 4; } while (g.measureText(text).width > 440 && z > 18); g.fillText(text, 256, big ? 268 : 66); });
const digit = (n: number) => cv(128, 128, (g) => { g.fillStyle = '#0a0202'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff2b1c'; g.shadowColor = '#ff2b1c'; g.shadowBlur = 16; g.font = '700 98px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); });

/** the third one, only ever far away in 3D: hairless, thin, too long in the arms */
const third = () => cv(128, 384, (g) => { g.clearRect(0, 0, 128, 384); g.fillStyle = '#b9c2c4'; g.filter = 'blur(1px)'; const l = (w: number, ...p: number[]) => { g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = '#a9b3b6'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  l(9, 42, 88, 30, 160, 26, 246); l(9, 86, 88, 99, 160, 102, 250); l(13, 55, 196, 52, 290, 50, 378); l(13, 73, 196, 77, 290, 79, 378); g.beginPath(); g.moveTo(38, 82); g.lineTo(90, 82); g.lineTo(78, 200); g.lineTo(50, 200); g.fill(); l(11, 64, 56, 64, 84); g.fillStyle = '#ccd4d5'; g.beginPath(); g.ellipse(64, 36, 17, 25, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(6,8,9,.9)'; g.beginPath(); g.ellipse(57, 36, 4.6, 5.6, 0, 0, 7); g.ellipse(72, 36, 4.6, 5.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,38,40,.5)'; g.lineWidth = 2; for (let y = 104; y < 160; y += 11) { g.beginPath(); g.moveTo(50, y + 5); g.quadraticCurveTo(64, y - 3, 78, y + 5); g.stroke(); } });
/** a dark screen with a face in it: the reflection of someone standing behind the chair */
function faceScreen(url: string, x: number, size: number, bright: number) { const t = cv(512, 300, (g) => { g.fillStyle = '#050708'; g.fillRect(0, 0, 512, 300); }); const im = new Image(); im.onload = () => { const g = (t.image as HTMLCanvasElement).getContext('2d')!; g.filter = `brightness(${bright}) blur(1.2px) saturate(.5)`; g.drawImage(im, x - size / 2, 150 - size * .46, size, size); t.needsUpdate = true; }; im.src = url; return t; }

type Mat = THREE.ShaderMaterial;
function material(lights: Lights, map: THREE.Texture | null, kind: number, tint = '#ffffff', scale = 1, transparent = false): Mat {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent, uniforms: { ...lights, uMap: { value: map }, uKind: { value: kind }, uTint: { value: new THREE.Color(tint) }, uScale: { value: scale }, uOp: { value: 1 } } });
}
const box = new THREE.BoxGeometry(1, 1, 1), quad = new THREE.PlaneGeometry(1, 1);
type V3 = [number, number, number];
const B = ({ p, s, m, r }: { p: V3; s: V3; m: THREE.Material; r?: number }) => <mesh geometry={box} material={m} position={p} scale={s} rotation-y={r ?? 0} />;

/* ---------- the corridor (fifth floor, then sixth) ---------- */
const FRAMES = [-8, -13, -18, -23.5];
function Corridor({ L, tex, name }: { L: Lights; tex: Record<string, THREE.Texture>; name: string }) {
  const m = useMemo(() => ({
    floor: material(L, tex.tiles, 2, '#ffffff', .82), wall: material(L, tex.plaster, 1, '#ffffff', .45), ceil: material(L, tex.plaster, 0, '#bdbab2', .5), door: material(L, tex.white, 3, '#4b3426'), frame: material(L, tex.white, 0, '#2c2119'), metal: material(L, tex.white, 3, '#8b8d8c'),
    tubes: Array.from({ length: 11 }, () => new THREE.MeshBasicMaterial({ color: 0 })),
    pics: [1, 2, 3].map(() => material(L, tex.white, 4, '#d8cbb6')), name: material(L, plate(name, true), 4, '#cfc3ad'), gar: material(L, tex.garland, 4, '#a87a5c', 1, true),
    plates: ['1', '2', '3'].map(() => material(L, plate(translate(store.get().lang, 'ns_meera', { name, gender: 'n' })), 4)), red: new THREE.MeshBasicMaterial({ color: '#c01208' }),
  }), [L, tex, name]);
  const drags = useMemo(() => { const t = handTexture(), a: { p: V3; r: number; tilt: number; s: number }[] = []; for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, z = -2.2 - i * 1.02; if (s > 0 && FRAMES.some((f) => Math.abs(f - z) < .8)) continue; a.push({ p: [s * (W / 2 - .012), 1.05 + Math.sin(i * 2.4) * .3 + i * .012, z], r: -s * Math.PI / 2, tilt: Math.sin(i * 1.7) * .5, s: .9 + (i % 3) * .12 }); } return { m: material(L, t, 4, '#ffb9a0', 1, true), a }; }, [L]);
  const memorial = useRef<THREE.Group>(null), red = useRef<THREE.Mesh>(null);
  useFrame(() => {
    m.tubes.forEach((t, i) => t.color.setRGB(.05 + L.uL.value[i] * .95, .05 + L.uL.value[i], .05 + L.uL.value[i] * .96));
    // for one blink, the third photograph is what the fire left
    m.pics.forEach((p, i) => { const t = texture(FACE(i === 2 && now.id === 'nssix' && now.raw > .554 && now.raw < .568 ? 4 : i + 1)); if (t && p.uniforms.uMap.value !== t) p.uniforms.uMap.value = t; });
    const burnt = L.uBurn.value > .5; if (memorial.current) memorial.current.visible = burnt; if (red.current) red.current.visible = burnt;
  });
  const x = W / 2;
  return (
    <group>
      <B p={[0, -.05, -LEN / 2]} s={[W, .1, LEN]} m={m.floor} /><B p={[0, H + .05, -LEN / 2]} s={[W, .1, LEN]} m={m.ceil} />
      {[-1, 1].map((s) => <B key={s} p={[s * (x + .05), H / 2, -LEN / 2]} s={[.1, H, LEN]} m={m.wall} />)}
      <B p={[0, H / 2, -LEN]} s={[W, H, .1]} m={m.wall} /><B p={[0, 1.05, -LEN + .08]} s={[1, 2.1, .05]} m={m.door} />
      {Array.from({ length: 9 }, (_, i) => [-1, 1].map((s) => { const z = -4.2 - i * 4.6 - (s > 0 ? 1.4 : 0); if (s > 0 && FRAMES.some((f) => Math.abs(f - z) < 1.25)) return null; return (
        <group key={`${i}${s}`} position={[s * x, 0, z]}><B p={[0, 1.08, 0]} s={[.09, 2.16, 1.08]} m={m.frame} /><B p={[-s * .035, 1.03, 0]} s={[.07, 2.04, .92]} m={m.door} /><B p={[-s * .09, 1.02, .36]} s={[.05, .03, .12]} m={m.metal} /></group>); }))}
      {corridorPos.slice(0, 11).map((p, i) => <group key={i} position={[0, H - .05, p.z]}><B p={[0, .03, 0]} s={[1.34, .05, .1]} m={m.metal} /><mesh geometry={box} material={m.tubes[i]} position={[0, -.02, 0]} scale={[1.2, .035, .04]} /></group>)}
      <mesh ref={red} geometry={box} material={m.red} position={[0, 2.38, -LEN + .12]} scale={[.42, .16, .05]} />
      {/* the photographs, garlanded. Each one is closer. The last has only a name. */}
      <group ref={memorial} visible={false}>{drags.a.map((d, i) => <group key={`h${i}`} position={d.p} rotation-y={d.r}><mesh geometry={quad} material={drags.m} rotation-z={d.tilt} scale={[.19 * d.s, .26 * d.s, 1]} /></group>)}{FRAMES.map((z, i) => (
        <group key={z} position={[x - .03, 1.52, z]} rotation-y={-Math.PI / 2}>
          <mesh geometry={box} material={m.frame} scale={[.98, .98, .06]} /><mesh geometry={quad} material={i < 3 ? m.pics[i] : m.name} position={[0, 0, .036]} scale={[.86, .86, 1]} />
          <mesh geometry={quad} material={m.gar} position={[0, .06, .06]} scale={[1.16, 1.2, 1]} />{i < 3 && <mesh geometry={quad} material={m.plates[i]} position={[0, -.62, .03]} scale={[.62, .155, 1]} />}
        </group>))}</group>
    </group>
  );
}

/* ---------- the lift, at the near end of the corridor ---------- */
function Lift({ L, tex }: { L: Lights; tex: Record<string, THREE.Texture> }) {
  const m = useMemo(() => ({ steel: material(L, tex.white, 3, '#8f9490'), dark: material(L, tex.white, 0, '#2b2d2c'), floor: material(L, tex.tiles, 2, '#6f706c', 1.6), five: digit(5), six: digit(6), disp: new THREE.MeshBasicMaterial() }), [L, tex]);
  const mir = useRef<THREE.Mesh>(null), refl = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: '#8fa09b', side: THREE.DoubleSide }), []);
  const grp = useRef<THREE.Group>(null), a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const { id, u } = now, on = id === 'nslift' || (id === 'nssix' && u < .1); if (!grp.current || !a.current || !b.current) return; grp.current.visible = on; if (!on) return;
    const open = id === 'nssix' ? 1 : smooth(range(u, .62, .74)) + (1 - smooth(range(u, 0, .08))); a.current.position.x = -.4 - Math.min(1, open) * .78; b.current.position.x = .4 + Math.min(1, open) * .78;
    if (mir.current) { const tx = texture(HER), k = id === 'nslift' ? smooth(range(u, .34, .39)) * (1 - smooth(range(u, .45, .48))) : 0; if (tx && refl.map !== tx) { refl.map = tx; refl.needsUpdate = true; } mir.current.visible = !!tx && k > .01; refl.opacity = k * .42; mir.current.position.y = .99 + k * .02; }
    const six = id === 'nssix' || u > .46, map = six ? m.six : m.five; if (m.disp.map !== map) { m.disp.map = map; m.disp.needsUpdate = true; }
  });
  return (
    <group ref={grp} visible={false}>
      <B p={[0, -.04, .95]} s={[1.7, .1, 1.9]} m={m.floor} /><B p={[0, 2.35, .95]} s={[1.7, .1, 1.9]} m={m.steel} /><B p={[-.87, 1.15, .95]} s={[.06, 2.4, 1.9]} m={m.steel} /><B p={[.87, 1.15, .95]} s={[.06, 2.4, 1.9]} m={m.steel} /><B p={[0, 1.15, 1.92]} s={[1.7, 2.4, .06]} m={m.steel} />
      <B p={[0, 2.3, .03]} s={[2.8, .52, .1]} m={m.steel} /><B p={[-1.1, 1, .03]} s={[.6, 2.2, .1]} m={m.steel} /><B p={[1.1, 1, .03]} s={[.6, 2.2, .1]} m={m.steel} />
      <mesh ref={a} geometry={box} material={m.steel} position={[-.4, 1.02, -.04]} scale={[.8, 2.06, .04]} /><mesh ref={b} geometry={box} material={m.steel} position={[.4, 1.02, -.04]} scale={[.8, 2.06, .04]} />
      <mesh ref={mir} geometry={quad} material={refl} position={[.3, .99, -.012]} scale={[-.5, 1.83, 1]} visible={false} />
      <mesh geometry={quad} material={m.disp} position={[0, 2.2, .085]} scale={[.17, .17, 1]} /><B p={[.7, 1.2, .1]} s={[.16, .5, .03]} m={m.dark} />
    </group>
  );
}

/* ---------- the office ---------- */
const DESKS: [number, number][] = [0, 1, 2, 3].flatMap((r) => [0, -4, 4].map((x) => [x, -2.6 - r * 3.3] as [number, number])); // desk 0 is {N}'s
function headTexture() { return cv(128, 160, (g) => { g.clearRect(0, 0, 128, 160); g.fillStyle = '#c9d4d6'; const f = () => { g.beginPath(); g.ellipse(64, 46, 23, 29, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(52, 68); g.lineTo(76, 68); g.bezierCurveTo(80, 88, 112, 88, 122, 118); g.lineTo(126, 160); g.lineTo(2, 160); g.lineTo(6, 118); g.bezierCurveTo(16, 88, 48, 88, 52, 68); g.fill(); }; f(); g.fillStyle = '#07080a'; g.translate(3.4, 4); g.scale(.947, .985); f(); }); }
function Office({ L, tex }: { L: Lights; tex: Record<string, THREE.Texture> }) {
  const m = useMemo(() => ({
    floor: material(L, tex.tiles, 2, '#d5d6d2', .82), wall: material(L, tex.plaster, 1, '#ffffff', .45), ceil: material(L, tex.plaster, 0, '#b9b8b2', .5), desk: material(L, tex.white, 3, '#a48a66'), leg: material(L, tex.white, 0, '#4d5152'), chair: material(L, tex.white, 0, '#23282c'), mon: material(L, tex.white, 0, '#191b1d'), paper: material(L, tex.white, 0, '#d9d4c5'),
    screens: DESKS.map(() => new THREE.MeshBasicMaterial({ color: 0, map: tex.sheet })), tubes: Array.from({ length: N }, () => new THREE.MeshBasicMaterial({ color: 0 })), head: material(L, headTexture(), 4, '#ffffff', 1, true),
  }), [L, tex]);
  const faces = useMemo(() => ({ behind: faceScreen(FACE(2), 165, 290, .42), eyes: faceScreen(FACE(4), 256, 430, .8) }), []);
  useEffect(() => () => { faces.behind.dispose(); faces.eyes.dispose(); }, [faces]);
  const chairs = useRef<(THREE.Group | null)[]>([]), head = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const { id, u, raw } = now;
    m.tubes.forEach((t, i) => t.color.setRGB(.05 + L.uL.value[i] * .95, .05 + L.uL.value[i], .05 + L.uL.value[i] * .96));
    // {N}'s screen is always on; after the typing starts, the others wake up one by one
    m.screens.forEach((s, i) => { const on = i === 0 ? 1 : id === 'nsdesk' ? (raw > .84 + (i % 5) * .025 ? 1 : 0) : id === 'nsgo' ? (raw > .33 ? 1 : 0) : 0; s.color.setScalar(on * .8);
      // the screen dies with the lights: in the black glass, someone is standing behind the chair. Later, all of them look back.
      const map = i === 0 && id === 'nsdesk' && raw > .438 && raw < .5 ? faces.behind : id === 'nsdesk' && raw > .93 ? faces.eyes : tex.sheet; if (map !== tex.sheet) s.color.setScalar(1); if (s.map !== map) { s.map = map; s.needsUpdate = true; } });
    const roll = id === 'nsdesk' ? smooth(range(raw, .68, .78)) : 0, c = chairs.current[5]; if (c) { c.position.z = DESKS[5][1] + .85 + roll * .95; c.position.x = OX + DESKS[5][0] - roll * 1.7; c.rotation.y = roll * 2.3; }
    // the new employee: only an outline behind the screen
    if (head.current) { const here = (id === 'nshello' && u < .665) || (id === 'nsgo' && raw < .18); head.current.visible = here; const up = id === 'nshello' ? smooth(range(u, .38, .44)) : smooth(range(raw, .1, .15)); head.current.position.y = 1.16 + up * .1; m.head.uniforms.uTint.value.setScalar(.6); }
  });
  const hy = H / 2;
  return (
    <group>
      <group position={[OX, 0, -6.2]}><B p={[0, -.05, 0]} s={[14, .1, 15]} m={m.floor} /><B p={[0, H + .05, 0]} s={[14, .1, 15]} m={m.ceil} /><B p={[-7, hy, 0]} s={[.1, H, 15]} m={m.wall} /><B p={[7, hy, 0]} s={[.1, H, 15]} m={m.wall} /><B p={[0, hy, -7.5]} s={[14, H, .1]} m={m.wall} /><B p={[0, hy, 7.5]} s={[14, H, .1]} m={m.wall} /></group>
      {officePos.map((p, i) => <mesh key={i} geometry={box} material={m.tubes[i]} position={[p.x, H - .06, p.z]} scale={[1.2, .035, .05]} />)}
      {DESKS.map(([x, z], i) => (
        <group key={i} position={[OX + x, 0, z]}>
          <B p={[0, .73, 0]} s={[1.6, .04, .75]} m={m.desk} /><B p={[-.76, .36, 0]} s={[.04, .72, .7]} m={m.leg} /><B p={[.76, .36, 0]} s={[.04, .72, .7]} m={m.leg} /><B p={[0, .95, -.39]} s={[1.6, .5, .03]} m={m.leg} />
          <B p={[0, 1.08, -.12]} s={[.62, .38, .04]} m={m.mon} /><mesh geometry={quad} material={m.screens[i]} position={[0, 1.08, -.097]} scale={[.58, .34, 1]} /><B p={[0, .82, -.14]} s={[.08, .16, .05]} m={m.mon} />
          <B p={[0, .76, .16]} s={[.42, .02, .15]} m={m.mon} /><B p={[.55, .775, .05]} s={[.22, .05 + (i % 3) * .04, .3]} m={m.paper} r={.2 * (i % 4)} />
        </group>))}
      {DESKS.map(([x, z], i) => <group key={i} ref={(g) => { chairs.current[i] = g; }} position={[OX + x, 0, z + .85]} rotation-y={(i % 3 - 1) * .3}><B p={[0, .46, 0]} s={[.48, .07, .46]} m={m.chair} /><B p={[0, .84, .22]} s={[.44, .56, .05]} m={m.chair} /><B p={[0, .23, 0]} s={[.05, .42, .05]} m={m.leg} /><B p={[0, .05, 0]} s={[.52, .04, .07]} m={m.leg} /><B p={[0, .05, 0]} s={[.07, .04, .52]} m={m.leg} /></group>)}
      <mesh ref={head} geometry={quad} material={m.head} position={[OX, 1.16, -1.95]} scale={[.62, .78, 1]} visible={false} />
    </group>
  );
}

/* ---------- Meera ---------- */
function Her({ C, O }: { C: Lights; O: Lights }) {
  const far = useRef<THREE.Mesh>(null), thirdTex = useMemo(third, []), mt = useMemo(() => material(C, null, 4, '#ffffff', 1, true), [C]), mo3 = useMemo(() => material(O, null, 4, '#ffffff', 1, true), [O]);
  const ref = useRef<THREE.Mesh>(null), mc = useMemo(() => material(C, null, 4, '#ffffff', 1, true), [C]), mo = useMemo(() => material(O, null, 4, '#ffffff', 1, true), [O]);
  useFrame(({ camera }) => {
    const m = ref.current, tx = texture(HER), { id, raw } = now; if (!m) return; m.visible = false;
    // the third one: at the back of camera 2, and behind Meera at the end of the sixth floor. Nobody points him out.
    if (far.current) { const f = far.current, cam2 = id === 'nscam' && raw > .29 && raw < .38, end = id === 'nssix' && raw > .97; f.visible = cam2 || end; if (f.visible) { const mm = cam2 ? mo3 : mt; mm.uniforms.uMap.value = thirdTex; mm.uniforms.uTint.value.setScalar(cam2 ? 1.25 : .01); f.material = mm; const q: [number, number] = cam2 ? [OX - 2.1, -8.2] : [.5, -39]; f.position.set(q[0], .96, q[1]); f.scale.set(.64, 1.92, 1); f.rotation.y = Math.atan2(camera.position.x - q[0], camera.position.z - q[1]); } }
    // the light above {N} comes on at last: she is hanging from it
    const hang = id === 'nslights' && raw > .944 && raw < .972 ? texture(HANG) : null; if (id === 'nslights') texture(HANG);
    if (hang) { if (m.material !== mc) m.material = mc; mc.uniforms.uMap.value = hang; mc.uniforms.uTint.value.setScalar(1.1); m.visible = true; m.position.set(.06, 1.62, -1.92); m.scale.set(.75, 2.63, 1); m.rotation.set(0, 0, store.get().reduced ? 0 : Math.sin(performance.now() / 420) * .045); return; }
    if (!tx) return;
    let p: [number, number] | null = null, office = false, dark = false;
    if (id === 'nslights' && raw > .795 && raw < .835) p = [.1, -7.4];                       // under the last light, for a blink
    if (id === 'nscam' && raw > .59 && raw < .7) { p = [OX + 1.35, -2.1]; office = true; }   // beside {N}'s empty chair
    if (id === 'nscam' && raw > .855) p = [.1, -4.2 + range(raw, .855, .92) * 1.3];            // on camera 1, where {N} is standing
    if (id === 'nslift' && raw > .82) { p = [.05, -8.6]; dark = true; }
    if (id === 'nssix' && raw > .955) p = [-.35, -26.2];
    if (id === 'nssix' && raw > .605 && raw < .624) p = [-.12, camera.position.z - 1.75];     // the torch comes back; she is in it
    if (!p) return;
    const mat = office ? mo : mc; if (m.material !== mat) m.material = mat; mat.uniforms.uMap.value = tx; mat.uniforms.uTint.value.setScalar(dark ? 1 : .9);
    m.visible = true; m.position.set(p[0], .86, p[1]); m.scale.set(.47, 1.72, 1); m.rotation.set(0, Math.atan2(camera.position.x - p[0], camera.position.z - p[1]), 0);
  });
  return <><mesh ref={far} geometry={quad} visible={false} renderOrder={4} /><mesh ref={ref} geometry={quad} renderOrder={5} /></>;
}

/** the sixth floor is still burning, very slowly: ash and sparks in the torchlight */
function Embers({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null), geo = useMemo(() => { const p = new Float32Array(count * 3); for (let i = 0; i < count; i++) { p[i * 3] = (Math.random() - .5) * 2.5; p[i * 3 + 1] = Math.random() * H; p[i * 3 + 2] = -Math.random() * 9; } return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)); }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ camera, clock }, dt) => { const m = ref.current; if (!m) return; m.visible = now.id === 'nssix' || (now.id === 'nslift' && now.raw > .66); if (!m.visible) return; m.position.z = camera.position.z; const a = geo.attributes.position.array as Float32Array, t = clock.elapsedTime; for (let i = 0; i < count; i++) { a[i * 3 + 1] += Math.min(.05, dt) * (.05 + (i % 7) * .022); a[i * 3] += Math.sin(t * .7 + i) * .0009; if (a[i * 3 + 1] > H) a[i * 3 + 1] = 0; } geo.attributes.position.needsUpdate = true; });
  return <points ref={ref} geometry={geo} visible={false}><pointsMaterial size={.017} color="#ff7a30" transparent opacity={.75} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation /></points>;
}

/* ---------- time, lights, camera ---------- */
/** `raw` follows the scroll exactly (switches); `u` is eased (the camera) */
const now = { id: '' as string, raw: 0, u: 0 };
const LIT = [.74, .69, .65, .61, .57, .52, .46, .4, .3, .16]; // when corridor lights 1–10 come on; light 0, above {N}, never does
const since = new Float32Array(N * 2);
/** a tube starting up: a few blinks, then steady; now and then an old one stutters */
function tube(slot: number, on: boolean, t: number, level = 1): number {
  if (!on) { since[slot] = 0; return 0; } if (!since[slot]) since[slot] = t;
  const k = t - since[slot]; if (store.get().reduced) return level;
  if (k < .55) return Math.sin(k * 17 + slot) > .15 ? level * .8 : .03; return level * (Math.sin(t * .9 + slot * 2.1) > .992 ? .35 : 1);
}

function Director({ C, O, reduced }: { C: Lights; O: Lights; reduced: boolean }) {
  const { gl, scene, camera, size } = useThree(), cam = camera as THREE.PerspectiveCamera, dpr = useThree((s) => s.viewport.dpr), setDpr = useThree((s) => s.setDpr);
  const rt = useMemo(() => new THREE.WebGLRenderTarget(2, 2), []), perf = useMemo(() => ({ n: 0, sum: 0, level: 0, glitch: 0 }), []);
  const lens = useMemo(() => { const mat = new THREE.ShaderMaterial({ vertexShader: LENS_VERT, fragmentShader: LENS_FRAG, depthTest: false, depthWrite: false, uniforms: { tScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uSpeed: { value: 0 }, uGlitch: { value: 0 }, uReduced: { value: 0 } } }); const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); s.add(q); return { mat, s, q, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; }, [rt]);
  useEffect(() => { rt.setSize(Math.round(size.width * dpr), Math.round(size.height * dpr)); lens.mat.uniforms.uRes.value.set(size.width * dpr, size.height * dpr); }, [size, dpr, rt, lens]);
  useEffect(() => () => { rt.dispose(); lens.mat.dispose(); lens.q.geometry.dispose(); }, [rt, lens]);
  useEffect(() => events.on((e) => { if (e === 'cam-switch' || e === 'lights-off') perf.glitch = .5; }), [perf]);
  const pos = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    perf.sum += delta; perf.n++; if (perf.n === 90) { if (perf.sum / perf.n > 1 / 38 && perf.level < 2) { perf.level++; setDpr(perf.level === 1 ? 1 : .75); } perf.n = 0; perf.sum = 0; }
    const id = SCENES[live.sceneIndex]?.id ?? '', raw = live.local, t = state.clock.elapsedTime, dt = Math.min(.05, delta);
    if (id !== now.id) { now.id = id; now.u = raw; } now.raw = raw; now.u += (raw - now.u) * (1 - Math.exp(-dt * 5)); const u = now.u;
    const portrait = size.width < size.height, bob = reduced ? 0 : Math.sin(t * 1.4) * .012;
    let fov = portrait ? 74 : 56; const c = C.uL.value, o = O.uL.value;
    // ---- lights off by default
    for (let i = 0; i < N; i++) { c[i] = 0; o[i] = 0; }
    C.uBurn.value = 0; C.uTorch.value = 0; C.uAmb.value = .03; O.uAmb.value = .05; C.uFog.value = .0016; O.uFog.value = .0007;
    [C, O].forEach((l) => { l.uXC.value[0].set(0, 0, 0); l.uXC.value[1].set(0, 0, 0); });
    O.uXP.value[0].set(OX, 1.12, -2.35); O.uXC.value[0].set(.2, .32, .4);   // {N}'s monitor

    O.uXP.value[1].set(OX + 5.6, 2.2, -5.5); O.uXC.value[1].set(.5, .62, .8); // a street lamp through the blinds
    if (id === 'nsdesk') {
      const on = raw < .43; for (let i = 0; i < N; i++) o[i] = tube(i, on, t, .95);
      if (on) O.uXC.value[1].set(0, 0, 0); if (raw > .84) { O.uXP.value[1].set(OX, 1.3, -9); O.uXC.value[1].set(.8, 1.1, 1.3).multiplyScalar(range(raw, .84, .95)); }
      const up = smooth(range(u, .46, .62)), over = smooth(range(u, .6, .7)); if (!on && raw < .84) O.uXC.value[1].multiplyScalar(2);
      pos.set(OX + lerp(.1, .15, up), lerp(1.2, 1.62, up) + bob, lerp(-1.25, -.9, up)); look.set(OX + lerp(0, 2.2, over), lerp(1.12, 1, up), lerp(-2.7, -7, up)); fov = portrait ? lerp(66, 78, up) : lerp(50, 60, up);
    } else if (id === 'nslights') {
      for (let i = 1; i < 11; i++) c[i] = tube(N + i, raw >= LIT[i - 1] && raw < .9, t); if (raw > .79 && raw < .84) c[1] *= Math.sin(t * 17) > 0 ? .2 : 1;
      if (raw > .944 && raw < .972) { c[0] = 1; C.uXP.value[0].set(.1, 1.75, -.75); C.uXC.value[0].set(.5, .55, .5); }
      C.uFog.value = .00022; pos.set(.1, 1.58 + bob, lerp(-1.1, -.5, u)); look.set(0, lerp(1.4, 1.45, u), -20); fov = portrait ? 70 : lerp(52, 44, smooth(range(u, .1, .75)));
    } else if (id === 'nscam') {
      for (let i = 0; i < 11; i++) c[i] = i % 3 === 1 ? .5 : .04; for (let i = 0; i < N; i++) o[i] = i % 4 === 0 ? .32 : .03;
      if (raw < .26 || raw >= .7) { pos.set(-1.05, 2.5, .35); look.set(.25, .6, -7); fov = portrait ? 82 : 66; c[0] = .55; }
      else if (raw < .38) { pos.set(OX + 6.4, 2.55, 1); look.set(OX - 1.5, .4, -7.5); fov = portrait ? 88 : 62; if (raw > .29) o[7] = .55; }
      else { pos.set(OX - 1.5, 2.3, 1.05); look.set(OX + .5, .8, -2.1); fov = portrait ? 74 : 58; o[1] = .8; }
    } else if (id === 'nslift') {
      const moving = raw > .1 && raw < .46; C.uXP.value[0].set(0, 2.2, 1); const f = raw > .46 && raw < .62 ? (Math.sin(t * 31) > .2 ? .35 : 1) : raw > .62 ? .3 : 1; C.uXC.value[0].set(.5, .56, .5).multiplyScalar(f);
      C.uBurn.value = raw > .5 ? 1 : 0; C.uFog.value = .0003; C.uAmb.value = .05; if (raw > .6) { C.uXP.value[1].set(0, 2.3, -LEN + .5); C.uXC.value[1].set(60, 5, 3).multiplyScalar(.75 + Math.sin(t * 2) * .25); c[4] = Math.sin(t * 7.3) + Math.sin(t * 11) > .6 ? .6 : .04; if (raw > .82) c[1] = Math.sin(t * 9.1) + Math.sin(t * 5.3) > .1 ? .55 : .03; } // she is only there in the flashes
      const sh = moving && !reduced ? (Math.random() - .5) * .012 : 0; pos.set(.05 + sh, 1.56 + sh + bob, 1.45); const d = Math.max(smooth(range(u, .12, .2)) * (1 - smooth(range(u, .32, .37))), smooth(range(u, .45, .49)) * (1 - smooth(range(u, .56, .66)))); look.set(0, lerp(1.25, 2.2, d), 0); const push = smooth(range(u, .8, .98)); fov = (portrait ? lerp(78, 60, d) : lerp(62, 40, d)) * (1 - push * .5);
    } else if (id === 'nssix') {
      C.uBurn.value = 1; C.uTorch.value = Math.sin(t * 5.1) > .985 ? .3 : 1; C.uAmb.value = .035; C.uFog.value = .0004; C.uXP.value[1].set(0, 2.3, -LEN + .5); C.uXC.value[1].set(60, 5, 3).multiplyScalar(.7 + Math.sin(t * 2) * .3); if (raw > .592 && raw < .605) C.uTorch.value = 0; if (raw > .624 && raw < .632) C.uTorch.value = .05; if (raw > .97) c[9] = .1;
      c[5] = raw > .8 && raw < .95 ? (Math.random() < .3 ? .3 : .05) : 0;
      // walk to each frame, stop, look; then on
      const stops: [number, number][] = [[0, -.6], [.12, -3.2], [.24, -7.9], [.35, -7.9], [.4, -12.9], [.47, -12.9], [.52, -17.9], [.58, -17.9], [.64, -23.4], [.88, -23.4], [.96, -23.2]];
      let z = stops[stops.length - 1][1]; for (let i = 0; i < stops.length - 1; i++) if (u >= stops[i][0] && u < stops[i + 1][0]) { z = lerp(stops[i][1], stops[i + 1][1], smooth(range(u, stops[i][0], stops[i + 1][0]))); break; }
      const turn = Math.max(...FRAMES.map((f) => smooth(clamp(1 - (Math.abs(z - f) - .25) / 2.2)))) * (1 - smooth(range(u, .9, .95)));
      pos.set(lerp(-.05, -.42, turn), 1.55 + bob + (reduced ? 0 : Math.abs(Math.sin(z * 2.2)) * .03), z); look.set(lerp(0, 1.35, turn), lerp(1.4, 1.2, turn), z - lerp(6, .02, turn)); fov = portrait ? 74 : lerp(60, 50, turn);
    } else { // nshello, nsgo: from the far side of the office, towards {N}'s old desk
      const hello = id === 'nshello'; if (hello) O.uAmb.value = .085;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const i = r * 3 + k; o[i] = tube(i, hello ? raw >= .2 + (3 - r) * .09 && raw < .66 : raw < .25 + (3 - r) * .025, t, hello ? 1.5 : 1.15); }
      pos.set(OX + lerp(1.4, .1, smooth(range(u, .15, .6))), 1.6 + bob, hello ? lerp(-12.6, -3.7, smooth(range(u, .12, .62))) : -11.2); look.set(OX, 1.22, -1.9); fov = portrait ? 70 : hello ? lerp(46, 40, u) : 40;
    }
    const px = reduced ? 0 : live.pointer.x * .07, py = reduced ? 0 : -live.pointer.y * .04; live.shake = Math.max(0, live.shake - dt * 1.4); const sh = reduced ? 0 : live.shake * .05;
    cam.position.set(pos.x + (id === 'nscam' ? 0 : px) + (Math.random() - .5) * sh, pos.y + (id === 'nscam' ? 0 : py) + (Math.random() - .5) * sh, pos.z); cam.lookAt(look); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    C.uTP.value.copy(cam.position); C.uTP.value.y -= .15; cam.getWorldDirection(C.uTD.value);
    perf.glitch = Math.max(0, perf.glitch - dt * 2.4);
    gl.setRenderTarget(rt); gl.setClearColor('#030405', 1); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null);
    const L = lens.mat.uniforms; L.uTime.value = t; L.uGlitch.value = perf.glitch * (reduced || store.get().safe ? .3 : 1); L.uReduced.value = reduced ? 1 : 0; gl.render(lens.s, lens.cam);
  }, 1);
  return null;
}

function World({ reduced }: { reduced: boolean }) {
  const C = useMemo(() => mk(corridorPos), []), O = useMemo(() => mk(officePos), []);
  const tex = useMemo(() => ({ tiles: tiles(), plaster: plaster(), white: white(), garland: garland(), sheet: sheet() }), []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  useEffect(() => { [HER, FACE(1), FACE(2), FACE(3)].forEach((u) => texture(u)); }, []);
  const s = store.get(), name = s.name.trim() || translate(s.lang, 'default_name', { name: '', gender: s.gender });
  return <><Corridor L={C} tex={tex} name={name} /><Lift L={C} tex={tex} /><Office L={O} tex={tex} /><Her C={C} O={O} /><Embers count={110} /><Director C={C} O={O} reduced={reduced} /></>;
}

export default function NightOffice({ small, reduced }: { small: boolean; reduced: boolean }) {
  return (
    <Canvas className="!absolute inset-0" dpr={small ? [1, 1.4] : [1, 1.6]} flat linear gl={{ antialias: false, powerPreference: 'high-performance', alpha: false }} camera={{ fov: 56, near: .05, far: 80 }} aria-hidden>
      <World reduced={reduced} />
    </Canvas>
  );
}
