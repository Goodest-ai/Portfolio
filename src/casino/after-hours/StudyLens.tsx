import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';

/*
 * The camera's lens. It decides where the eye goes: the notebook is sharp, the shelves and the
 * window fall soft behind it, and only the lamp glows. (The vignette is CSS, in .ah-atmosphere.)
 * Everything here eases out as the camera dives on to the page, so the landing is a clean,
 * flat sheet that lines up with the paper after it.
 */
type Props = { progress: MutableRefObject<number>; focus: THREE.Vector3; dive: readonly [number, number]; full: boolean };

const BOKEH = 6;
const ease =(a: number, b: number, value: number) => { const t = THREE.MathUtils.clamp((value - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export default function StudyLens({ progress, focus, dive, full }: Props) {
  const depth = useRef<DepthOfFieldEffect>(null);
  const target = useMemo(() => focus.clone(), [focus]);

  useFrame(() => {
    const settle = 1 - ease(dive[0], dive[0] + (dive[1] - dive[0]) * .7, progress.current);
    const lens = depth.current;
    if (!lens) return;
    /* Set here rather than as a prop: the prop does not reach the effect, and it would focus 3 units out. */
    if (lens.target !== target) lens.target = target;
    lens.bokehScale = BOKEH * settle;
  });

  return <EffectComposer multisampling={4} enableNormalPass={false}>
    {full ? <N8AO aoRadius={.55} distanceFalloff={.6} intensity={2.2} quality="medium" halfRes color="#05060a" /> : <></>}
    {full ? <DepthOfField ref={depth} worldFocusRange={2.3} bokehScale={BOKEH} resolutionScale={.5} /> : <></>}
    {/* High threshold: the bulb and the inside of the shade glow; the lit page and the cards do not. */}
    <Bloom intensity={.7} luminanceThreshold={2.2} luminanceSmoothing={.3} mipmapBlur radius={.65} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
  </EffectComposer>;
}
