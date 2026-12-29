'use client';

/**
 * CarXen Hero Gift: real-time WebGL gift box (three.js + react-three-fiber).
 * - Pearl lacquered box with clearcoat, crimson satin ribbon, sculpted 4-loop bow
 * - "idle" mode: compact floating trigger with slow spin, hover peek + inner glow
 * - "open" mode: drop-in, building shake, lid burst, light beam, particle confetti
 * Lighting is fully procedural (Lightformers), so no HDR files are fetched.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

type GiftMode = 'idle' | 'open';

const BASE_W = 1.6;
const BASE_H = 1.25;
const LID_W = 1.74;
const LID_H = 0.36;
const RIBBON_W = 0.26;
const BASE_TOP = BASE_H / 2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
const easeOutBack = (p: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};

function makeRadialTexture(inner: string, outer: string) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBeamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(255,240,220,1)');
  g.addColorStop(0.35, 'rgba(255,190,160,0.45)');
  g.addColorStop(1, 'rgba(255,120,100,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(canvas);
}

function CameraRig({ target }: { target: [number, number, number] }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.lookAt(...target);
  }, [camera, target]);
  return null;
}

/* ── Particle confetti burst (additive sparks) ──────────── */
function BurstParticles({ burstAt }: { burstAt: React.MutableRefObject<number | null> }) {
  const COUNT = 160;
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, velocities, colors, sprite } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const palette = [new THREE.Color('#ffffff'), new THREE.Color('#ffd9a8'), new THREE.Color('#ff3b30'), new THREE.Color('#ff8a7a')];
    for (let i = 0; i < COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.65;
      const speed = 2.2 + Math.random() * 3.4;
      const radial = Math.sqrt(1 - up * up);
      vel[i * 3] = Math.cos(theta) * radial * speed;
      vel[i * 3 + 1] = up * speed * 1.25;
      vel[i * 3 + 2] = Math.sin(theta) * radial * speed;
      pos[i * 3 + 1] = BASE_TOP;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return {
      positions: pos,
      velocities: vel,
      colors: col,
      sprite: makeRadialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'),
    };
  }, []);

  useFrame((state) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const mat = pts.material as THREE.PointsMaterial;
    const start = burstAt.current;
    if (start === null) {
      mat.opacity = 0;
      return;
    }
    const t = state.clock.elapsedTime - start;
    const k = 1.6; // air drag
    const travel = (1 - Math.exp(-k * t)) / k;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      attr.array[i * 3] = velocities[i * 3] * travel;
      attr.array[i * 3 + 1] = BASE_TOP + velocities[i * 3 + 1] * travel - 1.4 * t * t;
      attr.array[i * 3 + 2] = velocities[i * 3 + 2] * travel;
    }
    attr.needsUpdate = true;
    mat.opacity = Math.max(0, 1 - t / 1.7);
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.085}
        map={sprite}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        opacity={0}
      />
    </points>
  );
}

/* ── Sculpted Gift Model ────────────────────────────────── */
function GiftModel({
  mode,
  hovered,
  onBurst,
  onOpened,
}: {
  mode: GiftMode;
  hovered?: boolean;
  onBurst?: () => void;
  onOpened?: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const innerLightRef = useRef<THREE.PointLight>(null);

  const startAt = useRef<number | null>(null);
  const burstAt = useRef<number | null>(null);
  const burstFired = useRef(false);
  const openedFired = useRef(false);

  const materials = useMemo(() => {
    const box = new THREE.MeshPhysicalMaterial({
      color: '#f3f1ec',
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      sheen: 0.4,
      sheenColor: new THREE.Color('#ffffff'),
    });
    const ribbon = new THREE.MeshPhysicalMaterial({
      color: '#d0170f',
      roughness: 0.3,
      metalness: 0.08,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      sheen: 1,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#ff7a6e'),
    });
    const glow = new THREE.MeshBasicMaterial({
      map: makeRadialTexture('rgba(255,236,210,1)', 'rgba(255,120,90,0)'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.MeshBasicMaterial({
      map: makeBeamTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    return { box, ribbon, glow, beam };
  }, []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    const lid = lidRef.current;
    const bow = bowRef.current;
    const glow = glowRef.current;
    const beam = beamRef.current;
    const light = innerLightRef.current;
    if (!root || !lid || !bow || !glow || !beam || !light) return;
    const now = state.clock.elapsedTime;
    const glowMat = glow.material as THREE.MeshBasicMaterial;
    const beamMat = beam.material as THREE.MeshBasicMaterial;

    if (mode === 'idle') {
      // Static sculptural angle when unclicked (no continuous rotation); gentle float + hover lid peek
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0.52, 8, delta);
      root.position.y = Math.sin(now * 1.4) * 0.04;
      root.rotation.z = THREE.MathUtils.damp(root.rotation.z, 0, 8, delta);
      lid.position.y = THREE.MathUtils.damp(lid.position.y, BASE_TOP + (hovered ? 0.16 : 0), 10, delta);
      lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, hovered ? -0.12 : 0, 10, delta);
      const bowPulse = hovered ? 1.06 : 1;
      bow.scale.setScalar(THREE.MathUtils.damp(bow.scale.x, bowPulse, 12, delta));
      glowMat.opacity = THREE.MathUtils.damp(glowMat.opacity, hovered ? 0.85 : 0, 10, delta);
      light.intensity = THREE.MathUtils.damp(light.intensity, hovered ? 3 : 0, 10, delta);
      return;
    }

    // ── OPEN MODE: drop in → shake → burst ──
    if (startAt.current === null) startAt.current = now;
    const t = now - startAt.current;

    const DROP = 0.65;
    const SHAKE_END = 1.55;

    if (t < DROP) {
      const p = clamp01(t / DROP);
      root.position.y = THREE.MathUtils.lerp(2.6, 0, easeOutBack(p));
      root.scale.setScalar(THREE.MathUtils.lerp(0.45, 1, easeOutCubic(p)));
      root.rotation.y = THREE.MathUtils.lerp(-2.6, 0.55, easeOutCubic(p));
      root.rotation.x = THREE.MathUtils.lerp(0.4, 0, easeOutCubic(p));
    } else if (t < SHAKE_END) {
      const q = clamp01((t - DROP) / (SHAKE_END - DROP));
      const amp = 0.015 + 0.12 * q * q;
      root.position.y = 0;
      root.rotation.y = 0.55 + Math.sin(t * 3) * 0.04;
      root.rotation.z = Math.sin(t * 42) * amp;
      root.rotation.x = Math.cos(t * 35) * amp * 0.5;
      root.scale.set(1 + 0.035 * q, 1 - 0.06 * q, 1 + 0.035 * q);
      lid.position.y = BASE_TOP + Math.abs(Math.sin(t * 46)) * 0.05 * q;
      glowMat.opacity = q * 0.9;
      light.intensity = q * 6;
    } else {
      if (burstAt.current === null) burstAt.current = now;
      const b = now - burstAt.current;
      if (!burstFired.current) {
        burstFired.current = true;
        onBurst?.();
      }

      // Box recoils with a springy settle
      const spring = Math.exp(-5.5 * b) * Math.sin(17 * b);
      root.rotation.z = THREE.MathUtils.damp(root.rotation.z, 0, 10, delta);
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, 0, 10, delta);
      root.rotation.y += delta * 0.35;
      root.scale.set(1 - 0.08 * spring, 1 + 0.14 * spring, 1 - 0.08 * spring);

      // Lid launches upward with a tumble
      const lp = easeOutCubic(clamp01(b / 1.1));
      lid.position.y = BASE_TOP + lp * 4.6;
      lid.position.x = lp * 0.9;
      lid.rotation.x = -lp * 1.9;
      lid.rotation.z = lp * 1.1;

      // Light beam column + glow + inner light spike
      beam.scale.y = easeOutCubic(clamp01(b / 0.4));
      beamMat.opacity = b < 0.3 ? b / 0.3 : Math.max(0, 1 - (b - 0.3) / 1.2);
      glowMat.opacity = Math.max(0, 1 - b / 1.4);
      light.intensity = 4 + 30 * Math.exp(-3 * b);

      if (b > 0.8 && !openedFired.current) {
        openedFired.current = true;
        onOpened?.();
      }
    }
  });

  const lidMeshY = LID_H / 2 - 0.07;

  return (
    <>
      <group ref={rootRef}>
        {/* Base box */}
        <RoundedBox args={[BASE_W, BASE_H, BASE_W]} radius={0.07} smoothness={5} material={materials.box} castShadow />
        {/* Base ribbons (cross wrap) */}
        <mesh material={materials.ribbon}>
          <boxGeometry args={[RIBBON_W, BASE_H + 0.006, BASE_W + 0.012]} />
        </mesh>
        <mesh material={materials.ribbon}>
          <boxGeometry args={[BASE_W + 0.012, BASE_H + 0.006, RIBBON_W]} />
        </mesh>

        {/* Inner warm glow disc at the box mouth */}
        <mesh ref={glowRef} position={[0, BASE_TOP + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.glow}>
          <planeGeometry args={[2.6, 2.6]} />
        </mesh>
        <pointLight ref={innerLightRef} position={[0, BASE_TOP + 0.35, 0]} color="#ffb48a" intensity={0} distance={6} decay={2} />

        {/* Vertical light beam that erupts on open */}
        <mesh ref={beamRef} position={[0, BASE_TOP, 0]} scale={[1, 0.001, 1]} material={materials.beam}>
          <cylinderGeometry args={[0.95, 0.62, 3.4, 40, 1, true]} />
        </mesh>

        {/* Lid group (pivot at top of base) */}
        <group ref={lidRef} position={[0, BASE_TOP, 0]}>
          <RoundedBox
            args={[LID_W, LID_H, LID_W]}
            radius={0.06}
            smoothness={5}
            position={[0, lidMeshY, 0]}
            material={materials.box}
            castShadow
          />
          <mesh position={[0, lidMeshY, 0]} material={materials.ribbon}>
            <boxGeometry args={[RIBBON_W + 0.01, LID_H + 0.012, LID_W + 0.014]} />
          </mesh>
          <mesh position={[0, lidMeshY, 0]} material={materials.ribbon}>
            <boxGeometry args={[LID_W + 0.014, LID_H + 0.012, RIBBON_W + 0.01]} />
          </mesh>

          {/* Sculpted 4-loop satin bow */}
          <group ref={bowRef} position={[0, lidMeshY + LID_H / 2 + 0.02, 0]}>
            {[0, Math.PI / 2].map((rotY, pairIdx) => (
              <group key={pairIdx} rotation={[0, rotY + Math.PI / 4, 0]}>
                {[-1, 1].map((side) => (
                  <mesh
                    key={side}
                    material={materials.ribbon}
                    position={[side * 0.27, 0.2 - pairIdx * 0.03, 0]}
                    rotation={[0, 0, side * -0.62]}
                    scale={[1.1 - pairIdx * 0.12, 0.82 - pairIdx * 0.08, 0.42]}
                    castShadow
                  >
                    <torusGeometry args={[0.26, 0.075, 20, 64]} />
                  </mesh>
                ))}
              </group>
            ))}
            {/* Knot */}
            <mesh material={materials.ribbon} position={[0, 0.07, 0]} scale={[1, 0.78, 1]} castShadow>
              <sphereGeometry args={[0.13, 32, 24]} />
            </mesh>
            {/* Tails draping over the lid */}
            {[-1, 1].map((side) => (
              <mesh
                key={`tail-${side}`}
                material={materials.ribbon}
                position={[side * 0.32, -0.005, side * 0.18]}
                rotation={[0, side * 0.55, side * -0.06]}
              >
                <boxGeometry args={[0.62, 0.02, 0.17]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {mode === 'open' && <BurstParticles burstAt={burstAt} />}
    </>
  );
}

/* ── Studio lighting (procedural, no network fetch) ─────── */
function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3.5, 5, 3]} intensity={1.6} castShadow />
      <directionalLight position={[-4, 2, -2]} intensity={0.5} color="#ffd6c8" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 2]} scale={[6, 2, 1]} rotation={[Math.PI / 2.4, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} position={[-5, 1.5, 1]} scale={[3, 4, 1]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#ff9a8a" position={[5, 1, -1]} scale={[3, 4, 1]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer form="ring" intensity={2} position={[0, 3, -5]} scale={3} />
      </Environment>
    </>
  );
}

export default function GiftScene3D({
  mode,
  hovered = false,
  paused = false,
  onBurst,
  onOpened,
  className,
}: {
  mode: GiftMode;
  hovered?: boolean;
  paused?: boolean;
  onBurst?: () => void;
  onOpened?: () => void;
  className?: string;
}) {
  const isOpen = mode === 'open';
  const cameraPos: [number, number, number] = isOpen ? [3.4, 2.7, 4.6] : [2.5, 2.05, 3.2];
  const target: [number, number, number] = isOpen ? [0, 0.35, 0] : [0, 0.22, 0];

  return (
    <Canvas
      className={className}
      dpr={[1, 1.5]}
      frameloop={paused ? 'never' : 'always'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: cameraPos, fov: 34, near: 0.1, far: 50 }}
      shadows
      style={{ background: 'transparent' }}
    >
      <CameraRig target={target} />
      <StudioLights />
      <GiftModel mode={mode} hovered={hovered} onBurst={onBurst} onOpened={onOpened} />
      <ContactShadows
        position={[0, -BASE_H / 2 - 0.02, 0]}
        opacity={isOpen ? 0.55 : 0.45}
        scale={isOpen ? 7 : 4}
        blur={2.6}
        far={3}
        resolution={256}
        color="#000000"
      />
    </Canvas>
  );
}
