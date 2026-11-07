import { useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createKnightProfile, createManeProfile } from '../sculpture/materials';
import { brass, chrome, type StudyTextures } from './textures';

/** A soft pool of darkness under an object. It grounds things cheaply. */
export function ContactShadow({ texture, x, y, z, w, d, opacity = 1 }: { texture: THREE.Texture; x: number; y: number; z: number; w: number; d: number; opacity?: number }) {
  return <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[w, d]} />
    <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>;
}

export function Knight() {
  const profile = useMemo(createKnightProfile, []);
  const mane = useMemo(createManeProfile, []);
  const turned = useMemo(() => new THREE.LatheGeometry([
    [0, 0], [.92, 0], [.94, .05], [.9, .13], [.74, .2], [.68, .29], [.72, .36], [.6, .43], [.52, .5], [0, .5],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 64), []);
  const ivory = { color: '#eadfc8', roughness: .3, clearcoat: .7, clearcoatRoughness: .25 };
  return <group scale={.35} rotation={[0, .8, 0]}>
    <mesh position={[.07, -.02, -.25]} castShadow receiveShadow>
      <extrudeGeometry args={[profile, { depth: .5, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 5, curveSegments: 24 }]} />
      <meshPhysicalMaterial {...ivory} />
    </mesh>
    <mesh position={[.07, -.02, -.28]} castShadow>
      <extrudeGeometry args={[mane, { depth: .56, bevelEnabled: true, bevelSize: .02, bevelThickness: .03, bevelSegments: 3 }]} />
      <meshStandardMaterial color="#b3a68a" roughness={.45} />
    </mesh>
    {[-1, 1].map(side => <mesh key={side} position={[-.49, 2.4, side * .36]}><sphereGeometry args={[.055, 12, 10]} /><meshStandardMaterial color="#2a2424" roughness={.2} /></mesh>)}
    <mesh geometry={turned} castShadow receiveShadow><meshPhysicalMaterial {...ivory} /></mesh>
    <mesh position={[0, .015, 0]}><cylinderGeometry args={[.93, .93, .03, 64]} /><meshStandardMaterial {...chrome} /></mesh>
  </group>;
}

function Books({ textures }: { textures: StudyTextures }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const books = useMemo(() => {
    const palette = ['#4b2636', '#34403f', '#6c4a35', '#3f2e48', '#7b583d', '#2b2830', '#642f36', '#474535', '#9c7c52'];
    let seed = 2207;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const placed: Array<{ x: number; y: number; h: number; w: number; d: number; tilt: number; color: string }> = [];
    [-1.5, -.2, 1.1, 2.4, 3.7, 5].forEach(shelf => {
      let x = -10.6;
      while (x < -1.25) {
        const w = .1 + random() * .16, h = .72 + random() * .34, gap = random() > .93 ? .4 : .012;
        placed.push({ x: x + w / 2, y: shelf + h / 2, h, w, d: .55 + random() * .2, tilt: random() > .9 ? .13 : 0, color: palette[Math.floor(random() * palette.length)] });
        x += w + gap;
      }
    });
    return placed;
  }, []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D(), color = new THREE.Color();
    books.forEach((book, index) => {
      dummy.position.set(book.x, book.y, -4.45);
      dummy.rotation.set(0, 0, book.tilt);
      dummy.scale.set(book.w, book.h, book.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color.set(book.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [books]);
  return <group>
    <instancedMesh ref={ref} args={[undefined, undefined, books.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={.72} dithering />
    </instancedMesh>
    {[-1.5, -.2, 1.1, 2.4, 3.7, 5, 6.3].map(y => <mesh key={y} position={[-6, y - .05, -4.5]}><boxGeometry args={[9.7, .1, 1]} /><meshStandardMaterial map={textures.wood} color="#4a3024" roughness={.6} /></mesh>)}
    {[-10.8, -6.9, -3.6, -1.15].map(x => <mesh key={x} position={[x, 2, -4.5]}><boxGeometry args={[.1, 9, 1]} /><meshStandardMaterial map={textures.wood} color="#4a3024" roughness={.6} /></mesh>)}
    <mesh position={[-6, 2, -4.98]}><boxGeometry args={[9.7, 9, .04]} /><meshStandardMaterial color="#160f15" roughness={1} /></mesh>
  </group>;
}

export function Room({ textures }: { textures: StudyTextures }) {
  return <group>
    <mesh position={[0, 3, -5.1]} receiveShadow><boxGeometry args={[30, 12, .2]} /><meshStandardMaterial color="#2a1c2a" roughness={.95} dithering /></mesh>
    <mesh position={[0, -2.15, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[34, 26]} /><meshStandardMaterial map={textures.wood} color="#3a2a26" roughness={.55} metalness={.05} dithering /></mesh>
    <Books textures={textures} />
    {/* Picture on the wall between shelf and window, with its own small light. */}
    <group position={[1.32, 3.25, -4.96]}>
      <mesh><boxGeometry args={[2.3, 1.55, .08]} /><meshStandardMaterial {...brass} roughness={.42} /></mesh>
      <mesh position={[0, 0, .05]}><planeGeometry args={[2.14, 1.39]} /><meshStandardMaterial color="#1d2026" roughness={.95} /></mesh>
      <mesh position={[0, 0, .06]} rotation={[0, 0, -.25]}><torusGeometry args={[.42, .006, 6, 80]} /><meshStandardMaterial color="#a8926f" roughness={.6} /></mesh>
      <mesh position={[0, 0, .06]} rotation={[0, 0, .4]} scale={[1.5, .5, 1]}><torusGeometry args={[.56, .004, 6, 80]} /><meshStandardMaterial color="#a8926f" roughness={.6} /></mesh>
      <mesh position={[0, 1.03, .22]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.035, .035, 1.1, 16]} /><meshStandardMaterial {...brass} /></mesh>
      <pointLight position={[0, .85, .6]} intensity={1.6} distance={3.4} decay={2} color="#f2b679" />
    </group>
    {/* Window and curtain. */}
    <group position={[6.1, 3.1, -4.96]}>
      <mesh><planeGeometry args={[3.5, 5]} /><meshBasicMaterial map={textures.night} /></mesh>
      {[-1.75, 0, 1.75].map(x => <mesh key={x} position={[x, 0, .06]}><boxGeometry args={[.1, 5.1, .14]} /><meshStandardMaterial color="#17131a" roughness={.5} /></mesh>)}
      {[-2.5, -.2, 2.5].map(y => <mesh key={y} position={[0, y, .06]}><boxGeometry args={[3.6, .1, .14]} /><meshStandardMaterial color="#17131a" roughness={.5} /></mesh>)}
      <mesh position={[-2.25, -.75, .24]}><planeGeometry args={[1.25, 8]} /><meshStandardMaterial map={textures.curtain} roughness={.95} /></mesh>
    </group>
    {/* A chair pulled up on the visitor's side, for later. */}
    <group position={[-3.05, -2.15, 4.75]} rotation={[0, .5, 0]}>
      {[-.62, .62].map(x => <mesh key={x} position={[x, 1.75, .3]} castShadow><boxGeometry args={[.11, 3.5, .11]} /><meshStandardMaterial map={textures.wood} color="#3a241c" roughness={.45} /></mesh>)}
      <RoundedBox args={[1.5, .32, .1]} radius={.04} smoothness={2} position={[0, 3.38, .3]}><meshStandardMaterial map={textures.wood} color="#4a2f24" roughness={.4} /></RoundedBox>
      <RoundedBox args={[1.4, .18, .08]} radius={.03} smoothness={2} position={[0, 2.7, .3]}><meshStandardMaterial map={textures.wood} color="#3a241c" roughness={.45} /></RoundedBox>
    </group>
  </group>;
}

export function Desk({ textures }: { textures: StudyTextures }) {
  return <group>
    <RoundedBox args={[10.6, .3, 6.5]} radius={.12} smoothness={3} position={[0, .61, 0]} castShadow receiveShadow><meshStandardMaterial map={textures.wood} color="#a27f62" roughness={.38} metalness={.02} bumpMap={textures.wood} bumpScale={.5} dithering /></RoundedBox>
    <mesh position={[.05, .775, .25]} receiveShadow><boxGeometry args={[5.5, .022, 4.3]} /><meshPhysicalMaterial map={textures.felt} roughness={1} sheen={1} sheenColor="#a0627f" sheenRoughness={.55} dithering /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[.05 + side * 2.68, .788, .25]}><boxGeometry args={[.009, .004, 4.15]} /><meshStandardMaterial {...brass} roughness={.5} /></mesh>)}
    {[-1.82, 2.32].map(z => <mesh key={z} position={[.05, .788, z]}><boxGeometry args={[5.37, .004, .009]} /><meshStandardMaterial {...brass} roughness={.5} /></mesh>)}
    {[-4.5, 4.5].map(x => [-2.6, 2.6].map(z => <mesh key={`${x}${z}`} position={[x, -.85, z]} castShadow><boxGeometry args={[.46, 2.6, .46]} /><meshStandardMaterial map={textures.wood} color="#4b3026" roughness={.5} /></mesh>))}
    <mesh position={[0, .14, 0]} castShadow receiveShadow><boxGeometry args={[9.4, .62, 6]} /><meshStandardMaterial map={textures.wood} color="#5b3c2e" roughness={.5} /></mesh>
    {/* A dummy drawer so the live one has company. */}
    <group position={[-2.2, .13, 3.03]}>
      <mesh castShadow><boxGeometry args={[2.9, .44, .08]} /><meshStandardMaterial map={textures.wood} color="#6c4835" roughness={.45} /></mesh>
      <mesh position={[0, -.02, .06]}><boxGeometry args={[.62, .04, .08]} /><meshStandardMaterial {...chrome} /></mesh>
    </group>
    {/* A corner of a chessboard, set into the walnut. */}
    <group position={[3.46, .764, -.46]}>
      {[0, 1].map(file => [0, 1, 2].map(rank => <mesh key={`${file}${rank}`} position={[(file - .5) * .56, 0, (1 - rank) * .56]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[.56, .56]} />
        <meshStandardMaterial color={(file + rank) % 2 ? '#c5a57b' : '#2d1c17'} roughness={.42} />
      </mesh>))}
    </group>
  </group>;
}

export function DeskProps() {
  return <group>
    <group position={[-3.45, .78, -1.5]} rotation={[0, .13, 0]}>
      {[0, 1, 2].map(i => <group key={i} position={[i * .07, .075 + i * .16, 0]} rotation={[0, i * -.09, 0]}>
        <RoundedBox args={[1.18, .15, 1.65]} radius={.025} smoothness={2} castShadow receiveShadow><meshStandardMaterial color={['#273234', '#6d493b', '#3a2638'][i]} roughness={.75} /></RoundedBox>
        <mesh position={[.02, 0, .02]}><boxGeometry args={[1.14, .1, 1.6]} /><meshStandardMaterial color="#baaa8a" roughness={.9} /></mesh>
      </group>)}
    </group>
    <group position={[-2.05, .78, 1.05]}>
      <mesh receiveShadow><cylinderGeometry args={[.46, .46, .02, 48]} /><meshPhysicalMaterial color="#d8c7a9" roughness={.28} clearcoat={.5} /></mesh>
      <mesh position={[0, .22, 0]} castShadow><cylinderGeometry args={[.31, .24, .42, 48, 1, true]} /><meshPhysicalMaterial color="#d8c7a9" roughness={.25} side={THREE.DoubleSide} clearcoat={.6} /></mesh>
      <mesh position={[0, .43, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.31, .012, 8, 48]} /><meshPhysicalMaterial color="#e6d8bc" roughness={.25} clearcoat={.6} /></mesh>
      <mesh position={[0, .38, 0]}><cylinderGeometry args={[.295, .295, .005, 40]} /><meshStandardMaterial color="#1f0f0a" roughness={.12} /></mesh>
      <mesh position={[.33, .24, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[.13, .035, 10, 32]} /><meshPhysicalMaterial color="#d8c7a9" roughness={.25} clearcoat={.6} /></mesh>
    </group>
    <group position={[-.6, .78, -1.72]}>
      <mesh castShadow><cylinderGeometry args={[.25, .29, .07, 48]} /><meshStandardMaterial {...chrome} /></mesh>
      <mesh position={[0, .05, 0]}><sphereGeometry args={[.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial {...chrome} /></mesh>
    </group>
  </group>;
}

type LampProps = { shadeInner: Ref<THREE.MeshBasicMaterial>; bulb: Ref<THREE.MeshStandardMaterial>; head: THREE.Vector3; aim: THREE.Vector3 };

/** The lamp arcs over the desk so the light on the notebook has an obvious source. */
export function LampModel({ shadeInner, bulb, head, aim }: LampProps) {
  const base = useMemo(() => new THREE.Vector3(-1.62, .78, -1.42), []);
  const arm = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, .05, 0), new THREE.Vector3(0, 1.35, 0), new THREE.Vector3(.28, 2.08, .25),
    new THREE.Vector3(.92, 2.42, .68), head.clone().sub(base).add(new THREE.Vector3(-.02, .22, -.02)),
  ]), [base, head]);
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim.clone().sub(head).normalize()), [aim, head]);
  const profile = useMemo(() => [
    [.085, .34], [.11, .31], [.2, .24], [.36, .12], [.5, -.02], [.58, -.14], [.6, -.17],
  ].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const inner = useMemo(() => profile.map(point => new THREE.Vector2(Math.max(point.x - .012, 0), point.y - .008)), [profile]);
  return <group>
    <group position={base}>
      <mesh position={[0, .045, 0]} castShadow receiveShadow><cylinderGeometry args={[.42, .48, .09, 64]} /><meshStandardMaterial {...chrome} /></mesh>
      <mesh position={[0, .11, 0]} castShadow><cylinderGeometry args={[.07, .1, .05, 32]} /><meshStandardMaterial {...brass} /></mesh>
      {/* No shadow: this close to the bulb, the arm would throw a wedge across the book. */}
      <mesh><tubeGeometry args={[arm, 48, .035, 12, false]} /><meshStandardMaterial {...brass} /></mesh>
    </group>
    <group position={head} quaternion={quaternion}>
      <mesh><latheGeometry args={[profile, 64]} /><meshStandardMaterial color="#1f2c26" metalness={.72} roughness={.28} side={THREE.DoubleSide} /></mesh>
      <mesh><latheGeometry args={[inner, 64]} /><meshBasicMaterial ref={shadeInner} color="#ffcf94" side={THREE.BackSide} toneMapped={false} /></mesh>
      <mesh position={[0, -.17, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.6, .012, 8, 64]} /><meshStandardMaterial {...brass} /></mesh>
      <mesh position={[0, .1, 0]}><sphereGeometry args={[.15, 20, 16]} /><meshStandardMaterial ref={bulb} color="#fff0d4" emissive="#ffc27a" emissiveIntensity={3} toneMapped={false} /></mesh>
    </group>
  </group>;
}
