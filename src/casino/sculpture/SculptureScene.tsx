import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createKnightProfile, createManeProfile, createSculptureTextures } from './materials';

type SceneProps = {
  progress: MutableRefObject<number>;
  onReady: (invalidate: (() => void) | null) => void;
  onFailure: () => void;
};

const chrome = { color: '#c5c9ba', roughness: .2, metalness: .94 };
const ink = { color: '#303a2b', roughness: .32, metalness: .38 };
const ivory = { color: '#e8e3d1', roughness: .27, metalness: .17 };

function Knight() {
  const profile = useMemo(createKnightProfile, []);
  const mane = useMemo(createManeProfile, []);
  return <group position={[.3, -.0275, 0]}>
    <mesh position={[0, 0, -.28]} castShadow receiveShadow>
      <extrudeGeometry args={[profile, { depth: .56, steps: 1, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 4, curveSegments: 24 }]} />
      <meshPhysicalMaterial {...ivory} clearcoat={.5} clearcoatRoughness={.23} />
    </mesh>
    <mesh position={[0, 0, -.34]} castShadow>
      <extrudeGeometry args={[mane, { depth: .68, steps: 1, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 20 }]} />
      <meshStandardMaterial {...ink} />
    </mesh>
    {[-1, 1].map(side => <group key={side} position={[0, 0, side * .356]}>
      <mesh position={[-.56, 2.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[.052, 16, 12]} /><meshStandardMaterial color="#283122" roughness={.25} metalness={.4} />
      </mesh>
      <mesh position={[-1.08, 1.97, -.018]}>
        <sphereGeometry args={[.034, 12, 10]} /><meshStandardMaterial color="#4a5041" roughness={.55} />
      </mesh>
      <mesh position={[-.47, 2.9, -.015]} rotation={[0, 0, -.25]}>
        <capsuleGeometry args={[.018, .17, 3, 8]} /><meshStandardMaterial color="#929682" roughness={.4} />
      </mesh>
    </group>)}
    <mesh position={[-.03, .43, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[.77, .85, .14, 64]} /><meshStandardMaterial {...ivory} />
    </mesh>
    <mesh position={[-.03, .345, 0]} castShadow>
      <cylinderGeometry args={[.85, .87, .065, 64]} /><meshStandardMaterial {...chrome} />
    </mesh>
  </group>;
}

function PlayingCard({ texture }: { texture: THREE.Texture }) {
  return <group>
    <RoundedBox args={[.83, 1.18, .028]} radius={.035} smoothness={3} castShadow><meshStandardMaterial color="#e1ddcc" roughness={.62} /></RoundedBox>
    <mesh position={[0, 0, .016]}><planeGeometry args={[.79, 1.135]} /><meshStandardMaterial map={texture} roughness={.68} /></mesh>
    <mesh position={[0, 0, -.016]} rotation={[0, Math.PI, 0]}><planeGeometry args={[.79, 1.135]} /><meshStandardMaterial map={texture} roughness={.68} /></mesh>
  </group>;
}

export default function SculptureScene({ progress, onReady, onFailure }: SceneProps) {
  const textures = useMemo(createSculptureTextures, []);
  const knight = useRef<THREE.Group>(null);
  const cardA = useRef<THREE.Group>(null);
  const cardB = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const { camera, gl, invalidate } = useThree();

  useEffect(() => {
    camera.lookAt(0, 1.65, 0);
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    gl.domElement.addEventListener('webglcontextlost', lost);
    onReady(invalidate);
    invalidate();
    return () => {
      onReady(null);
      gl.domElement.removeEventListener('webglcontextlost', lost);
      Object.values(textures).forEach(texture => texture.dispose());
    };
  }, [camera, gl, invalidate, onReady, onFailure, textures]);

  useFrame(() => {
    const p = progress.current;
    if (knight.current) {
      knight.current.rotation.y = -.15 + p * Math.PI * .45;
      knight.current.position.y = p * .19;
    }
    if (cardA.current) {
      cardA.current.position.set(-.85 - p * .8, 1.25 + p * .47, -.58 + p * .35);
      cardA.current.rotation.set(.02 - p * .12, .42 + p * .15, .18 + p * .45);
    }
    if (cardB.current) {
      cardB.current.position.set(.95 + p * .73, 1.46 + p * .7, -.51 - p * .12);
      cardB.current.rotation.set(-.06 + p * .16, -.18 - p * .3, -.16 - p * .34);
    }
    if (rings.current) {
      rings.current.children.forEach((ring, index) => {
        ring.position.y = .1725 + index * .045 + p * index * .14;
        ring.rotation.y = p * (index % 2 ? .45 : -.45);
      });
    }
    if (orbit.current) orbit.current.rotation.set(.35 + p * .4, .2 + p * 1.4, -.32 + p * .6);
  });

  return <>
    <primitive attach="environment" object={textures.environment} />
    <ambientLight intensity={.75} color="#fff9e8" />
    <directionalLight position={[-3, 7, 6]} intensity={3.2} color="#fff8df" castShadow shadow-mapSize={[512, 512]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={5} shadow-camera-bottom={-3} shadow-bias={-.0006} />
    <directionalLight position={[4, 3, -3]} intensity={2.2} color="#d9e6c5" />
    <pointLight position={[-4, 1.5, 0]} intensity={7} color="#eedcc5" distance={12} decay={2} />
    <group ref={knight}><Knight /></group>
    <group ref={cardA}><PlayingCard texture={textures.spade} /></group>
    <group ref={cardB}><PlayingCard texture={textures.diamond} /></group>
    <mesh position={[.27, .08, 0]} receiveShadow castShadow><cylinderGeometry args={[.98, 1.04, .14, 64]} /><meshStandardMaterial {...ink} /></mesh>
    <group ref={rings} position={[.27, 0, 0]}>
      {[.99, .94, .88].map((radius, index) => <mesh key={radius} position={[0, .1725 + index * .045, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, .045, 64]} /><meshStandardMaterial {...(index === 1 ? ivory : chrome)} />
      </mesh>)}
    </group>
    <group ref={orbit} position={[.05, 1.72, 0]} rotation={[.35, .2, -.32]}>
      <mesh><torusGeometry args={[1.75, .008, 5, 96]} /><meshStandardMaterial color="#829364" metalness={.75} roughness={.36} transparent opacity={.58} /></mesh>
      <mesh position={[1.75, 0, 0]}><sphereGeometry args={[.033, 12, 10]} /><meshStandardMaterial color="#b3c66d" roughness={.33} metalness={.5} /></mesh>
    </group>
    <mesh position={[0, -.003, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 8]} /><shadowMaterial transparent opacity={.18} /></mesh>
  </>;
}
