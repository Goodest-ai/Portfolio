import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { createStudyTextures, pageSize } from './textures';
import { ContactShadow, Desk, DeskProps, Knight, LampModel, Room } from './StudySet';
import Notebook from './Notebook';
import StudyLens from './StudyLens';
import { cardGeometry } from './shapes';

type ObjectName = 'lamp' | 'card' | 'knight';
type Props = {
  progress: MutableRefObject<number>;
  pointer: MutableRefObject<{ x: number; y: number }>;
  lamp: boolean; flip: number; knight: boolean; compact: boolean;
  onObject: (name: ObjectName) => void;
  onProject: (index: number) => void;
  onReady: (invalidate: (() => void) | null) => void;
  onFailure: () => void;
};

const { clamp } = THREE.MathUtils;
const ease = (a: number, b: number, value: number) => { const t = clamp((value - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* Book position. The spine sits on x = BOOK.x and the right-hand page runs away from it. */
const BOOK = { x: .55, y: .787, z: .2, scale: 1.15 };
const PAGE_TOP = BOOK.y + .08 * BOOK.scale;
const LAMP_HEAD = vector(.1, 3.05, -.42);
const LAMP_AIM = vector(1, .9, .16);
/* Where the lens focuses: the middle of the open notebook. */
const FOCUS = vector(1.45, .85, .25);

/**
 * The shot list. Each key is a framing: where the camera is, what it looks at, the lens,
 * and how far the subject is pushed off-centre so captions have clean space.
 */
type Shot = { at: number; pos: THREE.Vector3; look: THREE.Vector3; fov: number; shiftX: number; shiftY: number };
const wideShots: Shot[] = [
  { at: 0, pos: vector(-1.1, 3.05, 12.4), look: vector(1, 1.42, -.2), fov: 31, shiftX: -.16, shiftY: 0 },
  { at: .18, pos: vector(-.7, 3.4, 10.6), look: vector(1.05, 1.3, -.1), fov: 31, shiftX: -.16, shiftY: 0 },
  { at: .46, pos: vector(1.15, 5.05, 4.15), look: vector(1.02, .84, .2), fov: 31, shiftX: -.18, shiftY: 0 },
  { at: .78, pos: vector(1.2, 6.2, 3.9), look: vector(1.06, .84, .52), fov: 31, shiftX: -.2, shiftY: 0 },
];
const tallShots: Shot[] = [
  { at: 0, pos: vector(.8, 5.1, 13.2), look: vector(.95, 1.1, -.2), fov: 36, shiftX: 0, shiftY: -.14 },
  { at: .18, pos: vector(1, 5.6, 11.8), look: vector(1.15, 1, -.1), fov: 36, shiftX: 0, shiftY: -.14 },
  { at: .46, pos: vector(1.5, 7.9, 3.9), look: vector(1.5, .84, .2), fov: 34, shiftX: 0, shiftY: -.14 },
  { at: .78, pos: vector(1.7, 10.2, 3.9), look: vector(1.7, .84, .5), fov: 34, shiftX: 0, shiftY: -.15 },
];

/*
 * The dive. After the last shot the camera drops straight down on to the right-hand page and
 * stops where the page's own ruling lands exactly on the paper the work section is printed on:
 * lines 34px apart, counted up from the bottom of the screen, with the red margin at 3.2%.
 * The crossfade to that paper is then paper on paper, with nothing to ghost.
 */
const DIVE = [.78, .94] as const;
const SCREEN_RULE = 34, SCREEN_MARGIN = .032;
/* The ruled page in world units, and its ruling in texture pixels (see ruleLines in textures.ts). */
const SHEET = { w: 1.66 * BOOK.scale, h: 2.23 * BOOK.scale, left: BOOK.x + .01 * BOOK.scale, top: BOOK.z - 2.23 * BOOK.scale / 2, y: BOOK.y + .081 * BOOK.scale };
const RULE = { first: 255, last: 1275, gap: 85, margin: 112, end: 990 };
const LOOK_DOWN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

function landing(width: number, height: number, fov: number, out: THREE.Vector3) {
  const tall = SHEET.h / SHEET.w;
  /* Wide enough that the ruling runs off the right edge, tall enough that it covers top to bottom. */
  const reach = (RULE.end - RULE.margin) / pageSize.width;
  const ruled = (RULE.last - RULE.first) / pageSize.height;
  const needed = Math.max(width * (1 - SCREEN_MARGIN) / reach, height / (tall * ruled)) + 4;
  /* Every page line must fall on a screen line, so the page's line gap is a whole number of 34px gaps. */
  const gapPerPixel = tall * RULE.gap / pageSize.height;
  const sheetPixels = Math.ceil(needed * gapPerPixel / SCREEN_RULE) * SCREEN_RULE / gapPerPixel;
  const perUnit = sheetPixels / SHEET.w;
  const distance = height / (perUnit * 2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  const margin = SHEET.left + RULE.margin / pageSize.width * SHEET.w;
  const x = margin - (SCREEN_MARGIN * width - .5 - width / 2) / perUnit;
  const first = SHEET.top + RULE.first / pageSize.height * SHEET.h;
  const last = SHEET.top + RULE.last / pageSize.height * SHEET.h;
  const half = height / 2 / perUnit;
  let z = clamp(BOOK.z - .15, first + half, last - half);
  /* Slide by under one line so the page's lines sit on the screen's. */
  const lineY = height / 2 + (first - z) * perUnit;
  let shift = ((height - .5 - lineY) % SCREEN_RULE + SCREEN_RULE) % SCREEN_RULE;
  if (shift > SCREEN_RULE / 2) shift -= SCREEN_RULE;
  z -= shift / perUnit;
  return out.set(x, SHEET.y + distance, z);
}

function shotAt(shots: Shot[], p: number) {
  let index = 0;
  while (index < shots.length - 2 && p > shots[index + 1].at) index++;
  const a = shots[index], b = shots[index + 1];
  const raw = clamp((p - a.at) / (b.at - a.at), 0, 1);
  return { a, b, t: raw * raw * (3 - 2 * raw) };
}

export default function StudyStage({ progress, pointer, lamp, flip, knight, compact, onObject, onProject, onReady, onFailure }: Props) {
  const { camera, gl, invalidate, scene, size, setDpr } = useThree();
  const textures = useMemo(() => createStudyTextures(() => invalidate()), [invalidate]);
  const cards = useMemo(() => ({ card: cardGeometry(), deck: cardGeometry(.74, 1.04, .08, .05) }), []);
  useEffect(() => () => { cards.card.dispose(); cards.deck.dispose(); }, [cards]);
  const levels = useRef({ lamp: 1 });
  /* Ambient occlusion and depth of field are the expensive part of the lens; a struggling device drops them. */
  const [rich, setRich] = useState(true);
  const state = useRef({ flip: 0, knight: 0, x: 0, y: 0, slow: 0, ambient: true });
  const piece = useRef<THREE.Group>(null);
  const drawer = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const spill = useRef<THREE.PointLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const shadeInner = useRef<THREE.MeshBasicMaterial>(null);
  const bulb = useRef<THREE.MeshStandardMaterial>(null);
  const halo = useRef<THREE.Sprite>(null);
  const beam = useRef<THREE.Mesh>(null);
  const nine = useRef<THREE.Group>(null);
  const nineFace = useRef<THREE.Mesh>(null);
  const dealt = useRef<Array<THREE.Group | null>>([]);
  const dealtFace = useRef<Array<THREE.Mesh | null>>([]);
  const dust = useRef<THREE.Points>(null);
  const steam = useRef<Array<THREE.Sprite | null>>([]);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const scratch = useMemo(() => new THREE.Vector3(), []);
  const landingSpot = useMemo(() => new THREE.Vector3(), []);
  const aimObject = useMemo(() => { const object = new THREE.Object3D(); object.position.copy(LAMP_AIM); return object; }, []);
  const beamRotation = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), LAMP_HEAD.clone().sub(LAMP_AIM).normalize()), []);
  const dustPositions = useMemo(() => {
    const data = new Float32Array(70 * 3);
    let seed = 91;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 70; i++) {
      const h = random(), radius = (.15 + h * 1.15) * Math.sqrt(random()), angle = random() * Math.PI * 2;
      data[i * 3] = LAMP_HEAD.x + (LAMP_AIM.x - LAMP_HEAD.x) * h + Math.cos(angle) * radius;
      data[i * 3 + 1] = LAMP_HEAD.y + (LAMP_AIM.y - LAMP_HEAD.y) * h;
      data[i * 3 + 2] = LAMP_HEAD.z + (LAMP_AIM.z - LAMP_HEAD.z) * h + Math.sin(angle) * radius;
    }
    return data;
  }, []);

  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', lost);
    onReady(invalidate); invalidate();
    return () => { onReady(null); canvas.removeEventListener('webglcontextlost', lost); document.body.style.cursor = ''; };
  }, [gl, invalidate, onReady, onFailure]);
  useEffect(() => () => textures.dispose(), [textures]);
  useEffect(() => { invalidate(); }, [lamp, flip, knight, compact, invalidate]);
  useEffect(() => { scene.environmentIntensity = .5; invalidate(); }, [scene, invalidate]);
  /* Small, cheap motion so the room doesn't freeze when the reader stops scrolling. */
  useEffect(() => {
    const id = window.setInterval(() => { if (state.current.ambient) invalidate(); }, compact ? 50 : 33);
    return () => window.clearInterval(id);
  }, [compact, invalidate]);

  useFrame(({ clock }, delta) => {
    const s = state.current, level = levels.current;
    const time = clock.elapsedTime;
    const factor = 1 - Math.exp(-Math.min(delta, .05) * 4.5);
    const dest = { flip: flip * Math.PI, knight: knight ? 1 : 0, x: pointer.current.x, y: pointer.current.y };
    let moving = false;
    (Object.keys(dest) as Array<keyof typeof dest>).forEach(key => {
      s[key] += (dest[key] - s[key]) * factor;
      if (Math.abs(dest[key] - s[key]) > .001) moving = true; else s[key] = dest[key];
    });
    const lampGoal = lamp ? 1 : 0;
    level.lamp += (lampGoal - level.lamp) * factor;
    if (Math.abs(lampGoal - level.lamp) > .002) moving = true; else level.lamp = lampGoal;

    /* If the device is struggling, keep the look and drop the extras. */
    s.slow = s.slow * .97 + Math.min(delta, .2) * .03;
    if (s.ambient && s.slow > .07 && time > 4) { s.ambient = false; setDpr(1); setRich(false); }

    const p = progress.current;
    const shots = compact ? tallShots : wideShots;
    const { a, b, t } = shotAt(shots, p);
    const aspect = size.width / Math.max(size.height, 1);
    const fit = clamp((compact ? .46 : 1.45) / aspect, 1, 1.9);
    const fitStrength = 1 - ease(.8, 1, p);
    const dive = ease(DIVE[0], DIVE[1], p), loose = 1 - dive;
    const breathe = s.ambient ? Math.sin(time * .32) * .012 : 0;
    lookTarget.lerpVectors(a.look, b.look, t);
    scratch.lerpVectors(a.pos, b.pos, t).sub(lookTarget).multiplyScalar(1 + (fit - 1) * fitStrength).add(lookTarget);
    /* Pointer drift and breathing settle out as the camera lands, so the page holds still. */
    camera.position.set(scratch.x + s.x * .22 * loose, scratch.y + (breathe - s.y * .12) * loose, scratch.z);
    camera.lookAt(lookTarget);
    const lens = camera as THREE.PerspectiveCamera;
    lens.fov = THREE.MathUtils.lerp(a.fov, b.fov, t);
    if (dive > 0) {
      camera.position.lerp(landing(size.width, size.height, lens.fov, landingSpot), dive);
      camera.quaternion.slerp(LOOK_DOWN, dive);
    }
    const narrow = compact || aspect < 1.1;
    const shiftX = (narrow ? 0 : THREE.MathUtils.lerp(a.shiftX, b.shiftX, t)) * loose;
    const shiftY = (compact ? THREE.MathUtils.lerp(a.shiftY, b.shiftY, t) : narrow ? -.12 * (1 - t) : 0) * loose;
    lens.setViewOffset(size.width, size.height, shiftX * size.width, shiftY * size.height, size.width, size.height);

    /* Three project cards, dealt one at a time from the deck on to the page. On a tall screen the
       landing frame still holds them, so they slide off the foot of the page before the paper takes over. */
    const sweep = aspect < 1.1 ? ease(.86, .94, p) * 1.9 : 0;
    dealt.current.forEach((card, index) => {
      if (!card) return;
      const deal = ease(.58 + index * .04, .68 + index * .04, p);
      const fanX = .9 + index * .66, fanZ = 1.24 + Math.abs(index - 1) * .05 + sweep;
      card.position.set(
        THREE.MathUtils.lerp(3.72, fanX, deal),
        THREE.MathUtils.lerp(.87 + index * .006, PAGE_TOP + .012 + index * .008, deal) + Math.sin(deal * Math.PI) * .75,
        THREE.MathUtils.lerp(1.72, fanZ, deal),
      );
      card.rotation.y = THREE.MathUtils.lerp(.1, .13 - index * .13, deal);
      const face = dealtFace.current[index];
      if (face) face.rotation.x = deal * Math.PI;
    });

    /* The ninth card: face down, unwilling to explain itself. */
    if (nine.current) nine.current.position.y = .797 + Math.abs(Math.sin(s.flip)) * .42;
    if (nineFace.current) nineFace.current.rotation.x = s.flip;

    /* A knight moves in an L: two squares back, one across. */
    if (piece.current) {
      const move = s.knight;
      const along = ease(0, .66, move), across = ease(.5, 1, move);
      piece.current.position.set(3.18 + across * .56, .775 + Math.sin(move * Math.PI) * .62, .1 - along * 1.12);
      piece.current.rotation.y = -.2 - move * .55;
    }
    if (drawer.current) drawer.current.position.z = 2.15 + ease(.55, 1, s.knight) * 1.2;

    /* Lighting. Warm lamp in front, cool moon from behind. Switching off trades one for the other. */
    const flicker = s.ambient ? 1 + Math.sin(time * 7.3) * .006 + Math.sin(time * 2.1) * .008 : 1;
    /* Once the camera has landed, the lamp goes down: the page darkens in the scene itself, so the hand-off
       to the night page is dark into dark rather than lit paper fading through grey. */
    const dusk = ease(DIVE[1], .985, p);
    const on = level.lamp * flicker * (1 - dusk);
    /* Bright enough to make a pool of light, not so bright the handwriting washes out. */
    if (spot.current) spot.current.intensity = 70 * on;
    /* The spill sits right above the left-hand page; kept low so that page doesn't burn out. */
    if (spill.current) spill.current.intensity = 1.6 * on;
    if (moon.current) moon.current.intensity = (.55 + (1 - level.lamp) * 1.25) * (1 - dusk * .8);
    if (shadeInner.current) shadeInner.current.color.setRGB(1.5 * on + .02, 1.05 * on + .02, .62 * on + .03);
    if (bulb.current) bulb.current.emissiveIntensity = 3.4 * on;
    /* The glow and the light cone hang between the camera and the page once it looks down, washing out
       the handwriting, so they fade as the camera moves over the book. */
    const overBook = 1 - ease(.2, .36, p);
    if (halo.current) (halo.current.material as THREE.SpriteMaterial).opacity = .42 * on * overBook;
    if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = .028 * on * overBook;
    if (dust.current) {
      dust.current.rotation.y = s.ambient ? Math.sin(time * .05) * .05 : 0;
      dust.current.position.y = s.ambient ? Math.sin(time * .17) * .05 : 0;
      (dust.current.material as THREE.PointsMaterial).opacity = .5 * on;
    }
    steam.current.forEach((puff, index) => {
      if (!puff) return;
      const life = ((time * .11 + index * .5) % 1);
      puff.position.set(-2.05 + Math.sin(time * .6 + index * 2) * .05, 1.25 + life * .85, 1.05);
      const size = .22 + life * .45;
      puff.scale.set(size, size * 1.5, 1);
      (puff.material as THREE.SpriteMaterial).opacity = s.ambient ? Math.sin(life * Math.PI) * .06 * Math.max(on, .25) : 0;
    });
    if (moving) invalidate();
  });

  const hover = (over: boolean) => (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); document.body.style.cursor = over ? 'pointer' : ''; };
  const activate = (name: ObjectName) => (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onObject(name); };
  const hotspot = { onPointerOver: hover(true), onPointerOut: hover(false) };

  return <>
    <color attach="background" args={['#0f1218']} />
    <fog attach="fog" args={['#0f1218', 16, 34]} />
    <primitive attach="environment" object={textures.environment} />
    <hemisphereLight args={['#3a4357', '#14130f', .85]} />
    <directionalLight ref={moon} position={[7, 6.5, -3.5]} intensity={.55} color="#9db6e4" />
    <spotLight ref={spot} position={LAMP_HEAD} target={aimObject} angle={.86} penumbra={1} intensity={96} distance={15} decay={2} color="#ffc98e" castShadow shadow-mapSize={compact ? [768, 768] : [2048, 2048]} shadow-bias={-.0004} shadow-radius={6} shadow-camera-near={.2} shadow-camera-far={12} />
    <primitive object={aimObject} />
    <pointLight ref={spill} position={[LAMP_HEAD.x, LAMP_HEAD.y + .55, LAMP_HEAD.z]} intensity={6} distance={9} decay={2} color="#f4b67c" />
    <pointLight position={[-6.8, 5.2, -2.8]} intensity={7} distance={8} decay={2} color="#e4a166" />
    <directionalLight position={[-2, 3, 9]} intensity={.32} color="#a9abb8" />

    <Room textures={textures} />
    <Desk textures={textures} />
    <DeskProps />

    <ContactShadow texture={textures.contact} x={BOOK.x + .97} y={.789} z={BOOK.z} w={2.9} d={3.5} opacity={.75} />
    <ContactShadow texture={textures.contact} x={-1.62} y={.789} z={-1.42} w={1.5} d={1.5} />
    <ContactShadow texture={textures.contact} x={-2.05} y={.789} z={1.05} w={1.4} d={1.4} />
    <ContactShadow texture={textures.contact} x={3.72} y={.789} z={1.72} w={1.6} d={1.8} opacity={.7} />
    <ContactShadow texture={textures.contact} x={1.9} y={.789} z={1.97} w={1.3} d={1.6} opacity={.5} />

    <group position={[BOOK.x, BOOK.y, BOOK.z]} scale={BOOK.scale}>
      <Notebook textures={textures} progress={progress} levels={levels} />
    </group>

    {/* The deck everything is dealt from: the same rounded card, eighty thick, back up. */}
    <mesh geometry={cards.deck} position={[3.72, .835, 1.72]} rotation={[0, .1, 0]} castShadow receiveShadow>
      <meshStandardMaterial attach="material-0" color="#e4d9c2" roughness={.8} />
      <meshPhysicalMaterial attach="material-1" map={textures.back} roughness={.42} clearcoat={.4} clearcoatRoughness={.3} />
      <meshStandardMaterial attach="material-2" color="#d6cab2" roughness={.8} />
    </mesh>

    {textures.projectCards.map((front, index) => <group key={index} ref={node => { dealt.current[index] = node; }} {...hotspot} onClick={event => { event.stopPropagation(); onProject(index); }}>
      <mesh geometry={cards.card} ref={node => { dealtFace.current[index] = node; }} castShadow>
        <meshStandardMaterial attach="material-0" color="#d6cab2" roughness={.8} />
        <meshPhysicalMaterial attach="material-1" map={textures.back} roughness={.42} clearcoat={.4} clearcoatRoughness={.3} />
        <meshPhysicalMaterial attach="material-2" map={front} roughness={.42} clearcoat={.4} clearcoatRoughness={.3} />
      </mesh>
    </group>)}

    <group ref={nine} position={[1.9, .797, 1.97]} rotation={[0, .4, 0]} {...hotspot} onClick={activate('card')}>
      <mesh geometry={cards.card} ref={nineFace} castShadow>
        <meshStandardMaterial attach="material-0" color="#d6cab2" roughness={.8} />
        <meshPhysicalMaterial attach="material-1" map={textures.back} roughness={.42} clearcoat={.4} clearcoatRoughness={.3} />
        <meshPhysicalMaterial attach="material-2" map={textures.nine} roughness={.42} clearcoat={.4} clearcoatRoughness={.3} />
      </mesh>
    </group>

    <group ref={piece} {...hotspot} onClick={activate('knight')}><Knight /></group>

    <group ref={drawer} position={[1.75, .13, 2.15]}>
      <mesh castShadow receiveShadow><boxGeometry args={[2.9, .42, 1.75]} /><meshStandardMaterial map={textures.wood} color="#6c4835" roughness={.45} /></mesh>
      <mesh position={[0, .215, -.02]}><boxGeometry args={[2.67, .012, 1.56]} /><meshStandardMaterial color="#1c2822" roughness={.98} /></mesh>
      <mesh position={[0, .224, 0]} rotation={[-Math.PI / 2, 0, -.03]}><planeGeometry args={[1.4, .93]} /><meshStandardMaterial map={textures.note} roughness={.9} /></mesh>
      <mesh position={[0, -.02, .94]}><boxGeometry args={[.62, .04, .08]} /><meshStandardMaterial color="#c9c7bf" metalness={1} roughness={.17} /></mesh>
    </group>

    <group {...hotspot} onClick={activate('lamp')}>
      <LampModel shadeInner={shadeInner} bulb={bulb} head={LAMP_HEAD} aim={LAMP_AIM} />
    </group>
    <sprite ref={halo} position={[LAMP_HEAD.x + .1, LAMP_HEAD.y - .27, LAMP_HEAD.z + .07]} scale={[1.7, 1.7, 1]}>
      <spriteMaterial map={textures.glow} transparent opacity={.42} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
    <mesh ref={beam} position={LAMP_HEAD.clone().lerp(LAMP_AIM, .5)} quaternion={beamRotation} raycast={() => null}>
      <cylinderGeometry args={[.5, 1.75, LAMP_HEAD.distanceTo(LAMP_AIM), 48, 1, true]} />
      <meshBasicMaterial map={textures.cone} transparent opacity={.028} depthWrite={false} side={THREE.FrontSide} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    <points ref={dust} raycast={() => null}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[dustPositions, 3]} /></bufferGeometry>
      <pointsMaterial map={textures.glow} size={.035} color="#ffdcae" transparent opacity={.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
    {[0, 1].map(index => <sprite key={index} ref={node => { steam.current[index] = node; }} raycast={() => null}>
      <spriteMaterial map={textures.glow} color="#e8dccb" transparent opacity={0} depthWrite={false} />
    </sprite>)}
    <StudyLens progress={progress} focus={FOCUS} dive={DIVE} full={rich && !compact} />
  </>;
}
