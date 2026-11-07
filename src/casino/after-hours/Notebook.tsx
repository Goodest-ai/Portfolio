import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { chrome, pageSize, type StudyTextures } from './textures';

const W = 1.68, H = 2.23;
const BOARD = .03, BLOCK = .05;
const SEGMENTS = 18;
const ease = (a: number, b: number, value: number) => {
  const t = THREE.MathUtils.clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const beats = { coverOpen: [.2, .34], leafTurn: [.27, .41], write: [.33, .58] } as const;

/** Bends one page around the spine. The free edge trails, the way paper does. */
function bendLeaf(geometry: THREE.BufferGeometry, turn: number) {
  const position = geometry.attributes.position;
  const lag = Math.sin(turn * Math.PI) * .42;
  const step = W / SEGMENTS;
  for (let row = 0; row <= 1; row++) {
    let x = 0, y = 0;
    for (let column = 0; column <= SEGMENTS; column++) {
      const index = row * (SEGMENTS + 1) + column;
      position.setXYZ(index, x, y, row === 0 ? -H / 2 : H / 2);
      const along = column / SEGMENTS;
      const angle = Math.PI * turn * (1 - lag * along) + lag * along * .5;
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

type Props = {
  textures: StudyTextures;
  progress: MutableRefObject<number>;
  levels: MutableRefObject<{ lamp: number }>;
};

export default function Notebook({ textures, progress, levels }: Props) {
  const cover = useRef<THREE.Group>(null);
  const pen = useRef<THREE.Group>(null);
  const glowCover = useRef<THREE.MeshBasicMaterial>(null);
  const glowPage = useRef<THREE.MeshBasicMaterial>(null);
  const shown = useRef(-1);
  const leaf = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(W, H, SEGMENTS, 1);
    bendLeaf(geometry, 0);
    return geometry;
  }, []);
  const reveal = useMemo(() => ({ value: 0 }), []);
  const leafBack = useMemo(() => {
    const map = textures.pageLeft.clone();
    map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1; map.offset.x = 1; map.needsUpdate = true;
    return map;
  }, [textures.pageLeft]);
  const ink = useMemo(() => {
    const material = new THREE.MeshStandardMaterial({ map: textures.ink, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    material.onBeforeCompile = shader => {
      shader.uniforms.uReveal = reveal;
      shader.uniforms.uMask = { value: textures.inkMask };
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float uReveal; uniform sampler2D uMask;\nvoid main() {')
        .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.a *= 1.0 - smoothstep(uReveal - .012, uReveal + .002, texture2D(uMask, vMapUv).r);`);
    };
    return material;
  }, [reveal, textures.ink, textures.inkMask]);
  useEffect(() => () => { leaf.dispose(); ink.dispose(); leafBack.dispose(); }, [leaf, ink, leafBack]);

  useFrame(() => {
    const p = progress.current;
    const openness = ease(beats.coverOpen[0], beats.coverOpen[1], p);
    if (cover.current) {
      cover.current.rotation.z = openness * Math.PI;
      const closed = BOARD + BLOCK + BLOCK + BOARD / 2 + BOARD / 2;
      cover.current.position.y = THREE.MathUtils.lerp(closed, BOARD / 2, ease(.15, .9, openness));
    }
    const turn = ease(beats.leafTurn[0], beats.leafTurn[1], p);
    if (turn !== shown.current) { bendLeaf(leaf, turn); shown.current = turn; }
    const written = ease(beats.write[0], beats.write[1], p);
    reveal.value = written * 1.02;
    const { lamp } = levels.current;
    const dark = THREE.MathUtils.clamp((.55 - lamp) / .45, 0, 1);
    if (glowCover.current) { glowCover.current.opacity = dark * (1 - openness); }
    if (glowPage.current) { glowPage.current.opacity = dark * turn; }
    if (pen.current) {
      const lines = textures.writing;
      const total = lines.length;
      const cursor = Math.min(written * total, total - .0001);
      const index = Math.floor(cursor), local = cursor - index;
      const line = lines[index];
      const width = Math.max(line.width, 1);
      const scribble = Math.sin(local * width * .085) * 11;
      const tipX = (line.x + local * width) / pageSize.width * W;
      const tipZ = -H / 2 + (line.y - line.size * .2 + scribble) / pageSize.height * H;
      const rest = new THREE.Vector3(W * .94, BOARD + BLOCK + .05, H * .62);
      const active = ease(.3, .35, p) * (1 - ease(.575, .62, p));
      const hop = Math.abs(Math.sin(written * total * Math.PI)) * .02;
      pen.current.position.set(
        THREE.MathUtils.lerp(rest.x, tipX, active),
        THREE.MathUtils.lerp(rest.y, BOARD + BLOCK + .012 + hop + Math.sin(active * Math.PI) * .22, active),
        THREE.MathUtils.lerp(rest.z, tipZ, active),
      );
      pen.current.rotation.set(THREE.MathUtils.lerp(Math.PI / 2 - .02, .42, active), .3 * (1 - active) - .35 * active, THREE.MathUtils.lerp(.15, -.55, active));
    }
  });

  const top = BOARD + BLOCK;
  return <group>
    {/* Back board and the stack of pages on the right. */}
    <mesh position={[W / 2 + .01, BOARD / 2, 0]} castShadow receiveShadow><boxGeometry args={[W + .02, BOARD, H + .05]} /><meshStandardMaterial color="#3a2035" roughness={.72} /></mesh>
    <mesh position={[W / 2, BOARD + BLOCK / 2, 0]} castShadow receiveShadow><boxGeometry args={[W - .02, BLOCK, H]} /><meshStandardMaterial color="#d3c6a9" roughness={.9} /></mesh>
    <mesh position={[W / 2, top + .0012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W - .02, H]} /><meshStandardMaterial map={textures.pageRight} roughness={.82} /></mesh>
    <mesh position={[W / 2, top + .0024, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ink} renderOrder={2}><planeGeometry args={[W - .02, H]} /></mesh>
    <mesh position={[W / 2, top + .0036, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
      <planeGeometry args={[W - .02, H]} />
      <meshBasicMaterial ref={glowPage} map={textures.glowPage} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    {/* Spine. */}
    <mesh position={[0, .03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.034, .034, H + .05, 12, 1, false]} /><meshStandardMaterial color="#2e1a2b" roughness={.6} /></mesh>
    {/* The leaf that turns: a title page in front, house rules on the back. */}
    <group position={[0, top + .004, 0]}>
      <mesh geometry={leaf} castShadow receiveShadow><meshStandardMaterial map={textures.titleLeaf} roughness={.85} side={THREE.FrontSide} /></mesh>
      <mesh geometry={leaf} receiveShadow><meshStandardMaterial map={leafBack} roughness={.85} side={THREE.BackSide} /></mesh>
    </group>
    {/* The cover carries its own page stack, so the book opens level. */}
    <group ref={cover} position={[0, BOARD + BLOCK * 2 + BOARD, 0]}>
      <mesh position={[W / 2 + .01, 0, 0]} castShadow receiveShadow><boxGeometry args={[W + .02, BOARD, H + .05]} /><meshStandardMaterial color="#3f2238" roughness={.72} /></mesh>
      <mesh position={[W / 2 + .01, BOARD / 2 + .0012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W, H + .03]} /><meshStandardMaterial map={textures.cover} roughness={.74} /></mesh>
      <mesh position={[W / 2 + .01, BOARD / 2 + .0024, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <planeGeometry args={[W, H + .03]} />
        <meshBasicMaterial ref={glowCover} map={textures.glowCover} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[W / 2, -(BOARD + BLOCK) / 2, 0]} castShadow receiveShadow><boxGeometry args={[W - .02, BLOCK, H]} /><meshStandardMaterial color="#d3c6a9" roughness={.9} /></mesh>
      <mesh position={[W / 2, -BOARD / 2 - BLOCK - .001, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[W - .02, H]} /><meshStandardMaterial map={textures.endpaper} roughness={.9} /></mesh>
    </group>
    {/* The pen that writes by itself. Nobody has asked it to stop. */}
    <group ref={pen}>
      <group position={[0, .62, 0]}>
        <mesh castShadow><cylinderGeometry args={[.028, .028, 1.05, 16]} /><meshStandardMaterial color="#231b24" roughness={.22} metalness={.4} /></mesh>
        <mesh position={[0, .46, 0]}><cylinderGeometry args={[.03, .03, .2, 16]} /><meshStandardMaterial {...chrome} /></mesh>
        <mesh position={[0, -.58, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[.028, .12, 16]} /><meshStandardMaterial {...chrome} /></mesh>
      </group>
    </group>
  </group>;
}
