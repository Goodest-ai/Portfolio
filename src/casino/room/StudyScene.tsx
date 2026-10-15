import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, RoundedBox } from '@react-three/drei';
import type { OrbitControls as OrbitControlsType } from 'three-stdlib';
import * as THREE from 'three';
import { createRoomTextures, type RoomTextures } from './textures';

export type StudyObject = 'portrait' | 'mirror' | 'notebook';
type SceneProps = {
  selected: StudyObject | null;
  viewRevision: number;
  reducedMotion: boolean;
  onSelect: (object: StudyObject) => void;
  onReady: () => void;
  onFailure: () => void;
  onHover: (hovered: boolean) => void;
};

const brass = { color: '#b59858', metalness: .86, roughness: .29 };
const darkWood = { color: '#4c3022', roughness: .53, metalness: .04 };

function roundedShape(width: number, height: number, radius: number) {
  const s = new THREE.Shape();
  const x = -width / 2, y = -height / 2;
  s.moveTo(x + radius, y); s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius); s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height); s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius); s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function Molding({ width, height, depth = .1, thickness = .06, color = '#a78a4d' }: {
  width: number; height: number; depth?: number; thickness?: number; color?: string;
}) {
  return <group>
    {[-1, 1].map(side => <group key={side}>
      <RoundedBox args={[width, thickness, depth]} radius={.018} smoothness={2} position={[0, side * height / 2, 0]}>
        <meshStandardMaterial color={color} metalness={.7} roughness={.35} />
      </RoundedBox>
      <RoundedBox args={[thickness, height, depth]} radius={.018} smoothness={2} position={[side * width / 2, 0, 0]}>
        <meshStandardMaterial color={color} metalness={.7} roughness={.35} />
      </RoundedBox>
    </group>)}
  </group>;
}

function Architecture({ textures }: { textures: RoomTextures }) {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.04, .5]} receiveShadow>
      <planeGeometry args={[11, 10]} /><meshStandardMaterial color="#37231a" map={textures.wood} roughness={.65} />
    </mesh>
    {Array.from({ length: 15 }, (_, i) => <mesh key={i} position={[0, -.027, -4 + i * .62]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[11, .015]} /><meshStandardMaterial color="#1a100d" roughness={1} />
    </mesh>)}
    <mesh position={[0, 2.4, -3.98]} receiveShadow>
      <boxGeometry args={[10.8, 4.8, .18]} /><meshStandardMaterial map={textures.fabric} roughness={.92} />
    </mesh>
    {[-1, 1].map(side => <group key={side} position={[side * 5.25, 0, 0]} rotation={[0, -side * Math.PI / 2, 0]}>
      <mesh position={[0, 2.4, 0]} receiveShadow><boxGeometry args={[8, 4.8, .2]} /><meshStandardMaterial map={textures.fabric} roughness={.92} /></mesh>
      <mesh position={[0, .65, .15]}><boxGeometry args={[8, 1.3, .16]} /><meshStandardMaterial {...darkWood} map={textures.wood} /></mesh>
      <mesh position={[0, 1.32, .26]}><boxGeometry args={[8, .09, .15]} /><meshStandardMaterial {...darkWood} map={textures.wood} /></mesh>
      {[-3, -1, 1, 3].map(x => <group position={[x, .65, .26]} key={x}><Molding width={1.72} height={.95} color="#65452d" /></group>)}
      <mesh position={[0, 4.55, .2]}><boxGeometry args={[8, .18, .28]} /><meshStandardMaterial {...darkWood} /></mesh>
      <mesh position={[0, 4.38, .23]}><boxGeometry args={[8, .045, .31]} /><meshStandardMaterial {...brass} /></mesh>
    </group>)}
    <mesh position={[0, .63, -3.8]}><boxGeometry args={[10.5, 1.3, .18]} /><meshStandardMaterial {...darkWood} map={textures.wood} /></mesh>
    {[-4.2, -2.1, 0, 2.1, 4.2].map(x => <group key={x} position={[x, .65, -3.66]}><Molding width={1.8} height={.95} color="#6b472f" /></group>)}
    {[1.3, 4.4, .1].map((y, i) => <mesh key={y} position={[0, y, -3.65]}><boxGeometry args={[10.5, i === 1 ? .15 : .07, .22]} /><meshStandardMaterial {...darkWood} map={textures.wood} /></mesh>)}
    <mesh position={[0, 4.24, -3.5]}><boxGeometry args={[10.5, .035, .08]} /><meshStandardMaterial {...brass} /></mesh>
    <mesh position={[0, 4.78, 0]}><boxGeometry args={[10.8, .12, 8]} /><meshStandardMaterial color="#231c18" roughness={.9} /></mesh>
    <mesh position={[0, .005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[5.8, 4.3]} /><meshStandardMaterial color="#4b242a" roughness={1} />
    </mesh>
    {[2.12, -2.12].map(z => <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, .008, z]}><planeGeometry args={[5.75, .04]} /><meshStandardMaterial color="#9d7945" roughness={1} /></mesh>)}
    {[-2.85, 2.85].map(x => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, .008, 0]}><planeGeometry args={[.04, 4.25]} /><meshStandardMaterial color="#9d7945" roughness={1} /></mesh>)}
  </group>;
}

function Sconce({ x }: { x: number }) {
  return <group position={[x, 2.65, -3.57]}>
    <mesh><sphereGeometry args={[.13, 16, 12]} /><meshStandardMaterial {...brass} /></mesh>
    <mesh position={[0, 0, .25]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.035, .035, .5, 12]} /><meshStandardMaterial {...brass} /></mesh>
    <mesh position={[0, .18, .46]}><cylinderGeometry args={[.13, .21, .4, 24, 1, true]} /><meshStandardMaterial color="#dfbe80" side={THREE.DoubleSide} emissive="#eac789" emissiveIntensity={.3} roughness={.8} /></mesh>
    <pointLight position={[0, .12, .58]} intensity={5} distance={4.5} decay={2} color="#ffd795" />
  </group>;
}

function Chandelier() {
  return <group position={[0, 3.65, -.25]}>
    <mesh position={[0, .6, 0]}><cylinderGeometry args={[.025, .025, 1.2, 12]} /><meshStandardMaterial {...brass} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.7, .025, 8, 48]} /><meshStandardMaterial {...brass} /></mesh>
    {Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 3, x = Math.cos(angle) * .7, z = Math.sin(angle) * .7;
      return <group key={i} position={[x, 0, z]}>
        <mesh><cylinderGeometry args={[.035, .035, .3, 12]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[0, .15, 0]}><sphereGeometry args={[.095, 16, 12]} /><meshStandardMaterial color="#fff0c9" emissive="#ffdb92" emissiveIntensity={1.5} roughness={.45} /></mesh>
      </group>;
    })}
    <pointLight position={[0, -.25, 0]} color="#ffdc9e" intensity={18} distance={9} decay={2} />
  </group>;
}

function ChessPiece({ position, dark, kind }: { position: [number, number, number]; dark: boolean; kind: number }) {
  const profile = useMemo(() => [new THREE.Vector2(0, 0), new THREE.Vector2(.073, 0), new THREE.Vector2(.075, .025), new THREE.Vector2(.048, .045), new THREE.Vector2(.038, .07), new THREE.Vector2(.027, .14), new THREE.Vector2(.048, .18), new THREE.Vector2(.039, .21), new THREE.Vector2(0, .22)], []);
  return <group position={position} scale={kind > 0 ? 1.2 : 1}>
    <mesh castShadow><latheGeometry args={[profile, 16]} /><meshStandardMaterial color={dark ? '#241b16' : '#d4c09a'} metalness={.08} roughness={.3} /></mesh>
    <mesh position={[0, .24, 0]} castShadow><sphereGeometry args={[kind ? .042 : .045, 12, 10]} /><meshStandardMaterial color={dark ? '#241b16' : '#d4c09a'} roughness={.3} /></mesh>
    {kind > 0 && <mesh position={[0, .3, 0]}><boxGeometry args={[.023, .08, .023]} /><meshStandardMaterial color={dark ? '#241b16' : '#d4c09a'} roughness={.3} /></mesh>}
  </group>;
}

function Table({ textures, onSelect, onHover }: Pick<SceneProps, 'onSelect' | 'onHover'> & { textures: RoomTextures }) {
  const top = useMemo(() => roundedShape(3.9, 2.45, .45), []);
  const felt = useMemo(() => roundedShape(3.56, 2.11, .35), []);
  const chooseNotebook = (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect('notebook'); };
  return <group position={[0, 0, .2]}>
    <mesh position={[0, 1.12, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <extrudeGeometry args={[top, { depth: .15, bevelEnabled: true, bevelSize: .035, bevelThickness: .025, bevelSegments: 3, steps: 1, curveSegments: 16 }]} /><meshStandardMaterial {...darkWood} map={textures.wood} />
    </mesh>
    <mesh position={[0, 1.292, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <shapeGeometry args={[felt, 24]} /><meshStandardMaterial map={textures.felt} roughness={.97} />
    </mesh>
    {[-1.45, 1.45].map(x => <group key={x} position={[x, .1, 0]}>
      <mesh position={[0, .47, 0]} castShadow><cylinderGeometry args={[.11, .2, .95, 20]} /><meshStandardMaterial {...darkWood} map={textures.wood} /></mesh>
      <RoundedBox args={[.8, .12, 1.65]} radius={.05} smoothness={3} position={[0, 0, 0]} castShadow><meshStandardMaterial {...darkWood} /></RoundedBox>
      <mesh position={[0, .91, 0]}><torusGeometry args={[.13, .02, 8, 24]} /><meshStandardMaterial {...brass} /></mesh>
    </group>)}
    <group position={[-.55, 1.3, -.05]} rotation={[0, .16, 0]}>
      <RoundedBox args={[1.35, .06, 1.35]} radius={.025} smoothness={2} position={[0, .01, 0]}><meshStandardMaterial {...darkWood} /></RoundedBox>
      {Array.from({ length: 64 }, (_, index) => {
        const x = index % 8, z = Math.floor(index / 8);
        return <mesh key={index} position={[(x - 3.5) * .15, .045, (z - 3.5) * .15]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.15, .15]} /><meshStandardMaterial color={(x + z) % 2 ? '#4d3023' : '#c8b894'} roughness={.5} /></mesh>;
      })}
      {[[-.37, -.37, 0], [.37, .37, 1], [.075, .075, 0], [-.225, .225, 0], [.225, -.225, 1], [-.525, .375, 0]].map((p, index) => <ChessPiece key={index} position={[p[0], .05, p[1]]} dark={index % 2 === 0} kind={p[2]} />)}
    </group>
    <group position={[1.05, 1.32, -.28]} rotation={[-Math.PI / 2, 0, -.16]} onClick={chooseNotebook} onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
      <RoundedBox args={[.66, .87, .09]} radius={.025} smoothness={3} castShadow><meshStandardMaterial color="#19382c" roughness={.9} /></RoundedBox>
      <mesh position={[0, 0, .052]}><planeGeometry args={[.63, .83]} /><meshStandardMaterial map={textures.notebook} roughness={.9} /></mesh>
      <mesh position={[-.29, 0, .055]}><boxGeometry args={[.018, .83, .012]} /><meshStandardMaterial {...brass} /></mesh>
    </group>
    {[0, 1, 2].map(index => <mesh key={index} position={[.6 + index * .13, 1.31 + index * .006, .63]} rotation={[-Math.PI / 2, 0, -.2 + index * .18]} castShadow><planeGeometry args={[.29, .4]} /><meshStandardMaterial map={textures.cards} roughness={.85} side={THREE.DoubleSide} /></mesh>)}
    <group position={[1.25, 1.32, .6]}>
      <mesh><cylinderGeometry args={[.09, .09, .12, 24]} /><meshStandardMaterial color="#6f292a" roughness={.48} /></mesh>
      <mesh position={[0, .062, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.068, .005, 6, 24]} /><meshStandardMaterial {...brass} /></mesh>
    </group>
  </group>;
}

function Chair({ textures }: { textures: RoomTextures }) {
  return <group position={[0, 0, -2.28]}>
    <RoundedBox args={[1.28, 1.3, .21]} radius={.1} smoothness={4} position={[0, 1.3, 0]} castShadow><meshStandardMaterial color="#2d1916" roughness={.68} /></RoundedBox>
    <RoundedBox args={[1.38, .18, 1.05]} radius={.08} smoothness={3} position={[0, .66, .25]} castShadow><meshStandardMaterial color="#38211a" roughness={.6} /></RoundedBox>
    {[-1, 1].map(side => <group key={side}>
      <RoundedBox args={[.13, 1.65, .18]} radius={.04} smoothness={3} position={[side * .7, 1.05, -.04]}><meshStandardMaterial {...darkWood} map={textures.wood} /></RoundedBox>
      <RoundedBox args={[.15, .12, 1.1]} radius={.04} smoothness={3} position={[side * .7, 1.04, .32]}><meshStandardMaterial {...darkWood} map={textures.wood} /></RoundedBox>
      <mesh position={[side * .57, .3, .65]}><cylinderGeometry args={[.045, .065, .6, 12]} /><meshStandardMaterial {...darkWood} /></mesh>
    </group>)}
    {[-.32, .32].map(x => [1.05, 1.5].map(y => <mesh key={`${x}-${y}`} position={[x, y, .117]}><sphereGeometry args={[.026, 10, 8]} /><meshStandardMaterial color="#18100d" roughness={.7} /></mesh>))}
  </group>;
}

function Artwork({ textures, selected, onSelect, onHover }: Pick<SceneProps, 'selected' | 'onSelect' | 'onHover'> & { textures: RoomTextures }) {
  const pupils = useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  useFrame(({ pointer }) => {
    if (pupils.current) {
      pupils.current.position.x = THREE.MathUtils.clamp(pointer.x, -1, 1) * .014;
      pupils.current.position.y = THREE.MathUtils.clamp(pointer.y, -1, 1) * .007;
    }
  });
  return <group>
    <group position={[-2.65, 2.86, -3.57]} onClick={(event) => { event.stopPropagation(); onSelect('portrait'); }} onPointerMove={() => invalidate()} onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
      <mesh position={[0, 0, -.03]}><boxGeometry args={[1.92, 2.52, .15]} /><meshStandardMaterial color="#281b12" map={textures.wood} roughness={.6} /></mesh>
      <Molding width={1.92} height={2.52} thickness={.13} depth={.18} />
      <group position={[0, 0, .1]}><Molding width={1.73} height={2.33} thickness={.035} depth={.035} color="#d4b671" /></group>
      <mesh position={[0, 0, .07]}><planeGeometry args={[1.62, 2.16]} /><meshStandardMaterial map={textures.portrait} roughness={.91} /></mesh>
      <group position={[-.002, .132, .077]}>
        <group ref={pupils}>
          {[-.131, .136].map(x => <mesh key={x} position={[x, 0, 0]}><circleGeometry args={[.017, 20]} /><meshBasicMaterial color="#211d13" /></mesh>)}
        </group>
      </group>
      <mesh position={[0, -1.38, 0]}><boxGeometry args={[.73, .12, .04]} /><meshStandardMaterial {...brass} /></mesh>
      {selected === 'portrait' && <pointLight position={[0, 0, 1]} color="#efcd89" intensity={1.4} distance={2.5} />}
    </group>
    <group position={[2.68, 2.83, -3.5]} onClick={(event) => { event.stopPropagation(); onSelect('mirror'); }} onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
      <mesh scale={[.83, 1.18, 1]}><circleGeometry args={[1, 64]} /><meshPhysicalMaterial map={textures.mirror} color="#c8c4a5" metalness={.87} roughness={.14} clearcoat={1} clearcoatRoughness={.07} envMapIntensity={1.3} /></mesh>
      {[1, 1.09, 1.16].map((scale, i) => <mesh key={scale} scale={[.83 * scale, 1.18 * scale, 1]} position={[0, 0, -.015 + i * .012]}><torusGeometry args={[1, i === 1 ? .042 : .019, 8, 80]} /><meshStandardMaterial {...brass} color={i === 1 ? '#aa8547' : '#d2b36a'} /></mesh>)}
      {[0, Math.PI].map(angle => <group key={angle} position={[0, Math.cos(angle) * 1.4, 0]}>
        <mesh rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[.15, .15, .07]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[0, Math.cos(angle) * .13, 0]}><sphereGeometry args={[.045, 12, 10]} /><meshStandardMaterial {...brass} /></mesh>
      </group>)}
      {selected === 'mirror' && <group position={[.3, .38, .03]}>
        <mesh><planeGeometry args={[.008, .38]} /><meshBasicMaterial color="#fff1c7" transparent opacity={.75} /></mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}><planeGeometry args={[.008, .18]} /><meshBasicMaterial color="#fff1c7" transparent opacity={.65} /></mesh>
      </group>}
    </group>
  </group>;
}

function Plaque() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) { ctx.fillStyle = '#b39451'; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = '#5e4727'; ctx.lineWidth = 4; ctx.strokeRect(14, 14, 228, 228); ctx.fillStyle = '#332819'; ctx.font = '100px Georgia'; ctx.textAlign = 'center'; ctx.fillText('IX', 128, 160); }
    const result = new THREE.CanvasTexture(canvas); result.colorSpace = THREE.SRGBColorSpace; return result;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group position={[0, 3.15, -3.7]}>
    <mesh><boxGeometry args={[.56, .56, .045]} /><meshStandardMaterial {...brass} /></mesh>
    <mesh position={[0, 0, .025]}><planeGeometry args={[.52, .52]} /><meshStandardMaterial map={texture} metalness={.5} roughness={.45} /></mesh>
  </group>;
}

const views: Record<StudyObject | 'room', { position: [number, number, number]; target: [number, number, number] }> = {
  room: { position: [0, 3.25, 7.5], target: [0, 2.05, -1.25] },
  portrait: { position: [-2.4, 2.85, .15], target: [-2.65, 2.86, -3.57] },
  mirror: { position: [2.4, 2.8, .4], target: [2.68, 2.83, -3.5] },
  notebook: { position: [2.3, 3.6, 2.4], target: [.95, 1.32, -.1] },
};

function CameraGuide({ selected, viewRevision, reducedMotion }: Pick<SceneProps, 'selected' | 'viewRevision' | 'reducedMotion'>) {
  const controls = useRef<OrbitControlsType>(null);
  const moving = useRef(true);
  const destination = useRef(views.room);
  const { camera, invalidate, size } = useThree();
  useEffect(() => {
    const nextView = views[selected || 'room'];
    destination.current = size.width <= 700 && selected
      ? { position: nextView.position, target: [nextView.target[0], nextView.target[1] - .7, nextView.target[2]] }
      : nextView;
    moving.current = true;
    if (reducedMotion) {
      camera.position.fromArray(destination.current.position);
      controls.current?.target.fromArray(destination.current.target); controls.current?.update(); moving.current = false;
    }
    invalidate();
  }, [selected, viewRevision, reducedMotion, camera, invalidate, size.width]);
  useFrame((_, delta) => {
    if (!moving.current || !controls.current) return;
    const position = new THREE.Vector3(...destination.current.position);
    const target = new THREE.Vector3(...destination.current.target);
    const alpha = 1 - Math.exp(-delta * 4.5);
    camera.position.lerp(position, alpha); controls.current.target.lerp(target, alpha); controls.current.update();
    if (camera.position.distanceTo(position) < .006 && controls.current.target.distanceTo(target) < .006) moving.current = false;
    else invalidate();
  });
  return <OrbitControls ref={controls} makeDefault target={views.room.target} enablePan={false} enableDamping={!reducedMotion} dampingFactor={.1} minDistance={2.1} maxDistance={9.5} minPolarAngle={.35} maxPolarAngle={1.5} minAzimuthAngle={-.65} maxAzimuthAngle={.65} onStart={() => { moving.current = false; }} />;
}

export default function StudyScene(props: SceneProps) {
  const textures = useMemo(createRoomTextures, []);
  const targets = useMemo(() => {
    const table = new THREE.Object3D(); table.position.set(0, 0, -.3);
    const portrait = new THREE.Object3D(); portrait.position.set(-2.65, 2.8, -3.7);
    return { table, portrait };
  }, []);
  const { gl, invalidate } = useThree();
  const { onFailure, onReady } = props;
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    const canvas = gl.domElement; canvas.addEventListener('webglcontextlost', lost);
    onReady(); invalidate();
    return () => { canvas.removeEventListener('webglcontextlost', lost); Object.values(textures).forEach(texture => texture.dispose()); };
  }, [gl, textures, onFailure, onReady, invalidate]);
  return <>
    <color attach="background" args={['#100d0a']} />
    <fog attach="fog" args={['#17100d', 9, 20]} />
    <primitive attach="environment" object={textures.environment} />
    <ambientLight intensity={.35} color="#b7b09a" />
    <hemisphereLight args={['#d9c49b', '#21110d', .5]} />
    <primitive object={targets.table} /><primitive object={targets.portrait} />
    <spotLight position={[0, 4.4, 1.5]} target={targets.table} intensity={35} angle={.68} penumbra={.65} color="#ffdea7" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-.0005} />
    <spotLight position={[-2.65, 4.2, -2.9]} target={targets.portrait} intensity={7} angle={.48} penumbra={.5} color="#ffe2ab" />
    <Architecture textures={textures} />
    <Sconce x={-4.18} /><Sconce x={4.18} /><Chandelier />
    <Table textures={textures} onSelect={props.onSelect} onHover={props.onHover} />
    <Chair textures={textures} /><Plaque />
    <Artwork textures={textures} selected={props.selected} onSelect={props.onSelect} onHover={props.onHover} />
    <CameraGuide selected={props.selected} viewRevision={props.viewRevision} reducedMotion={props.reducedMotion} />
    <group onPointerMove={() => invalidate()}>
      <mesh position={[0, 2, -4.1]}><planeGeometry args={[11, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  </>;
}
