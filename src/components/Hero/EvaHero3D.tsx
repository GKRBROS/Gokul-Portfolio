import React, { Component, memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export interface EvaModelConfig {
  modelUrl: string;
  scale: number;
  positionX: number;
  positionY: number;
  positionZ: number;
  rotationY: number;
  cameraDistance: number;
  idleAnimation: boolean;
  pointerInteraction: boolean;
}

interface EvaMeshProps {
  config: EvaModelConfig;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  globalPointerRef: React.MutableRefObject<{ x: number; y: number; lastMove: number }>;
  hoveredRef: React.MutableRefObject<boolean>;
}

const INACTIVE_THRESHOLD_MS = 2000;

// Rotate a bone so the line to its child points in a given direction
function aim(bone: THREE.Object3D, child: THREE.Object3D, x: number, y: number, z: number) {
  bone.updateWorldMatrix(true, true);
  const current = child
    .getWorldPosition(new THREE.Vector3())
    .sub(bone.getWorldPosition(new THREE.Vector3()))
    .normalize();
  const swing = new THREE.Quaternion().setFromUnitVectors(
    current,
    new THREE.Vector3(x, y, z).normalize()
  );
  const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(parent.clone().invert().multiply(swing).multiply(parent));
}

// Lowers both arms from the T-pose and prepares the right arm's wave pose
function poseArms(scene: THREE.Object3D) {
  const find = (name: string) => scene.getObjectByName(`mixamorig_${name}`);
  const names = ['LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  const bones = names.map(find);
  if (bones.some((b) => !b)) return null;
  const [lArm, lFore, , arm, fore, hand] = bones as THREE.Object3D[];

  // The loaded scene is cached, so always start from the original rotations
  (bones as THREE.Object3D[]).forEach((b) => {
    b.userData.original ??= b.quaternion.clone();
    b.quaternion.copy(b.userData.original);
  });
  scene.updateMatrixWorld(true);

  const sideOf = (a: THREE.Object3D) => Math.sign(a.getWorldPosition(new THREE.Vector3()).x);
  aim(lArm, lFore, sideOf(lArm) * 0.38, -1, 0);
  const side = sideOf(arm);
  aim(arm, fore, side * 0.38, -1, 0);
  const armDown = arm.quaternion.clone();
  const foreDown = fore.quaternion.clone();
  const handDown = hand.quaternion.clone();

  // Raise arm out & slightly forward, bend forearm up toward the viewer
  aim(arm, fore, side * 0.9, 0.12, 0.22);
  aim(fore, hand, side * 0.18, 1, 0.25);

  // Twist forearm/hand so the palm faces +Z (toward the viewer)
  fore.updateWorldMatrix(true, true);
  const indexBone = find('RightHandIndex1');
  const pinkyBone = find('RightHandPinky1');
  const middleBone = find('RightHandMiddle1');

  if (indexBone && pinkyBone && middleBone) {
    const handPos = hand.getWorldPosition(new THREE.Vector3());
    const fingerDir = middleBone.getWorldPosition(new THREE.Vector3()).sub(handPos).normalize();
    const acrossDir = pinkyBone
      .getWorldPosition(new THREE.Vector3())
      .sub(indexBone.getWorldPosition(new THREE.Vector3()))
      .normalize();
    // Palm normal in world space
    const palmNormal = new THREE.Vector3().crossVectors(fingerDir, acrossDir).normalize();
    // Project palmNormal and desired (+Z) onto plane perpendicular to fingerDir
    const desired = new THREE.Vector3(0, 0, 1);
    const curProj = palmNormal.clone().addScaledVector(fingerDir, -palmNormal.dot(fingerDir));
    const desProj = desired.clone().addScaledVector(fingerDir, -desired.dot(fingerDir));
    if (curProj.lengthSq() > 1e-4 && desProj.lengthSq() > 1e-4) {
      curProj.normalize();
      desProj.normalize();
      const twistWorld = new THREE.Quaternion().setFromUnitVectors(curProj, desProj);
      const handParentWorld = hand.parent!.getWorldQuaternion(new THREE.Quaternion());
      hand.quaternion.premultiply(
        handParentWorld.clone().invert().multiply(twistWorld).multiply(handParentWorld)
      );
    }
  } else {
    // Fallback: rotate hand around its forearm axis so palm faces +Z
    const worldY = new THREE.Vector3(0, 1, 0);
    const twistWorld = new THREE.Quaternion().setFromAxisAngle(worldY, -side * (Math.PI / 2));
    const handParentWorld = hand.parent!.getWorldQuaternion(new THREE.Quaternion());
    hand.quaternion.premultiply(
      handParentWorld.clone().invert().multiply(twistWorld).multiply(handParentWorld)
    );
  }

  const armUp = arm.quaternion.clone();
  const foreUp = fore.quaternion.clone();
  const handUp = hand.quaternion.clone();

  // Forward axis as seen by the forearm: the hand waves side-to-side facing the viewer
  const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(
    arm.getWorldQuaternion(new THREE.Quaternion()).invert()
  );

  arm.quaternion.copy(armDown);
  fore.quaternion.copy(foreDown);
  hand.quaternion.copy(handDown);
  return { arm, fore, hand, armDown, armUp, foreDown, foreUp, handDown, handUp, axis };
}

const WAVE_EVERY = 9; // seconds between waves
const WAVE_LENGTH = 2.6; // seconds per wave

const EvaModelMesh: React.FC<EvaMeshProps> = ({
  config,
  animationsEnabled,
  reducedMotion,
  globalPointerRef,
  hoveredRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const idleBlendRef = useRef<number>(1);
  const idleClockRef = useRef<number>(0);

  const gltf = useGLTF(config.modelUrl);

  // Use gltf.scene directly so SkinnedMesh bindMatrix & boneInverses stay 100% intact
  const { normScale, normOffset, headBone, headRest, spineBone, spineRest, wave } = useMemo(() => {
    const scene = gltf.scene;
    let foundHead: THREE.Object3D | undefined;
    let foundSpine: THREE.Object3D | undefined;

    scene.traverse((child) => {
      if (/^(plane|floor|ground)/i.test(child.name)) {
        child.visible = false;
      } else {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.frustumCulled = false;
        }
        if (/head/i.test(child.name) && !foundHead) {
          foundHead = child;
        }
        if (/spine|chest|upperchest/i.test(child.name) && !foundSpine) {
          foundSpine = child;
        }
      }
    });

    const waveRig = poseArms(scene);
    // Remember the untouched rotations, even if the component mounts again
    [foundHead, foundSpine].forEach((bone) => {
      if (bone) bone.userData.rest ??= bone.rotation.clone();
    });

    scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.visible) {
        box.expandByObject(mesh);
      }
    });

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const s = 1.85 / (size.y || 1); // fit by height

    return {
      normScale: s,
      normOffset: new THREE.Vector3(-center.x * s, -center.y * s, -center.z * s),
      wave: waveRig,
      headBone: foundHead,
      headRest: (foundHead?.userData.rest as THREE.Euler) ?? new THREE.Euler(),
      spineBone: foundSpine,
      spineRest: (foundSpine?.userData.rest as THREE.Euler) ?? new THREE.Euler(),
    };
  }, [gltf.scene]);

  // The GLB's only clip ("mixamo.com", a single frame) collapses the skeleton,
  // so it is not played. All motion below is procedural.

  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(config.positionX, config.positionY, config.positionZ);
    groupRef.current.rotation.set(0, config.rotationY, 0);
  }, [config.positionX, config.positionY, config.positionZ, config.rotationY]);

  useFrame((_state, rawDelta) => {
    if (!groupRef.current || !animationsEnabled || reducedMotion) return;

    // Frame-rate-independent delta (clamped so tab-resume never jumps)
    const delta = Math.min(rawDelta, 0.05);
    idleClockRef.current += delta;
    const t = idleClockRef.current;

    const pointerIdleMs = performance.now() - globalPointerRef.current.lastMove;
    const cursorActive =
      config.pointerInteraction &&
      globalPointerRef.current.lastMove > 0 &&
      pointerIdleMs < INACTIVE_THRESHOLD_MS;

    // Smoothly blend between cursor tracking (0) and idle motion (1) after 2s inactivity
    const targetIdleWeight = cursorActive ? 0 : 1;
    const blendFactor = 1 - Math.exp(-3.2 * delta);
    idleBlendRef.current = THREE.MathUtils.lerp(idleBlendRef.current, targetIdleWeight, blendFactor);
    const idleW = idleBlendRef.current;

    const damp = 1 - Math.exp(-6.5 * delta);

    // Wave hello shortly after load, then every few seconds
    if (wave && config.idleAnimation) {
      const into = (t + WAVE_EVERY - 1.5) % WAVE_EVERY;
      const { smoothstep } = THREE.MathUtils;
      const w = smoothstep(into, 0, 0.6) * (1 - smoothstep(into, WAVE_LENGTH - 0.6, WAVE_LENGTH));
      wave.arm.quaternion.slerpQuaternions(wave.armDown, wave.armUp, w);
      wave.fore.quaternion.slerpQuaternions(wave.foreDown, wave.foreUp, w);
      wave.hand.quaternion.slerpQuaternions(wave.handDown, wave.handUp, w);
      wave.fore.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(wave.axis, Math.sin(into * 10) * 0.35 * w)
      );
    }

    // 1. Gentle floating + hover lift
    const hoverLift = hoveredRef.current ? 0.045 : 0;
    const bobY = config.idleAnimation ? Math.sin(t * 1.65) * 0.045 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      config.positionY + bobY + hoverLift,
      damp
    );

    // 2. Smoothly blended body rotation (cursor vs slow left-right idle sway)
    const cursorRotY = config.rotationY + globalPointerRef.current.x * 0.28;
    const idleRotY = config.idleAnimation
      ? config.rotationY + Math.sin(t * 0.65) * 0.22
      : config.rotationY;
    const blendedRotY = THREE.MathUtils.lerp(cursorRotY, idleRotY, idleW);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, blendedRotY, damp);

    // 3. Subtle breathing on spine/chest bone if present
    if (spineBone && config.idleAnimation) {
      spineBone.rotation.x = THREE.MathUtils.lerp(
        spineBone.rotation.x,
        spineRest.x + Math.sin(t * 1.65) * 0.025,
        damp
      );
    }

    // 4. Smoothly blended head gaze (cursor tracking <-> subtle idle look)
    if (headBone) {
      const idleLookX = config.idleAnimation ? Math.sin(t * 0.85) * 0.35 : 0;
      const idleLookY = config.idleAnimation ? Math.sin(t * 1.2) * 0.14 : 0;
      const lookX = THREE.MathUtils.lerp(globalPointerRef.current.x, idleLookX, idleW);
      const lookY = THREE.MathUtils.lerp(globalPointerRef.current.y, idleLookY, idleW);

      headBone.rotation.y = THREE.MathUtils.lerp(
        headBone.rotation.y,
        headRest.y + lookX * 0.22,
        damp
      );
      headBone.rotation.x = THREE.MathUtils.lerp(
        headBone.rotation.x,
        headRest.x - lookY * 0.14,
        damp
      );
    }
  });

  return (
    <group ref={groupRef} scale={config.scale}>
      <group position={normOffset} scale={normScale}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  );
};

class ModelErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const EvaHero3DInner: React.FC<{
  config: EvaModelConfig;
  animationsEnabled: boolean;
}> = ({ config, animationsEnabled }) => {
  const [webglSupported] = useState<boolean>(() => checkWebGLAvailable());
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [modelMissing, setModelMissing] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(true);
  const [tabVisible, setTabVisible] = useState<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      : false
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const globalPointerRef = useRef({ x: 0, y: 0, lastMove: 0 });
  const hoveredRef = useRef(false);
  const prevModelUrlRef = useRef<string>(config.modelUrl);

  useEffect(() => {
    if (prevModelUrlRef.current && prevModelUrlRef.current !== config.modelUrl) {
      useGLTF.clear(prevModelUrlRef.current);
      prevModelUrlRef.current = config.modelUrl;
    }
  }, [config.modelUrl]);

  // Pause rendering when off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Pause rendering when browser tab is hidden & track prefers-reduced-motion
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMqChange = () => setReducedMotion(Boolean(mq?.matches));
    mq?.addEventListener?.('change', onMqChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener?.('change', onMqChange);
    };
  }, []);

  // Track both desktop pointer and mobile touch coordinates
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const updateCoords = (clientX: number, clientY: number) => {
      const nx = (clientX / window.innerWidth) * 2 - 1;
      const ny = -((clientY / window.innerHeight) * 2 - 1);
      globalPointerRef.current = { x: nx, y: ny, lastMove: performance.now() };
    };

    const onPointerMove = (e: PointerEvent) => updateCoords(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updateCoords(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setModelMissing(false);
    fetch(config.modelUrl, { method: 'HEAD', cache: 'no-cache' })
      .then((res) => {
        if (!cancelled && !res.ok) setModelMissing(true);
      })
      .catch(() => {
        if (!cancelled) setModelMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [config.modelUrl]);

  const fallbackView = (
    <div className="hero-3d-fallback" role="region" aria-label="Eva 3D Model Status">
      <div style={{ textAlign: 'center', padding: '1.5rem', maxWidth: 340 }}>
        <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.45rem' }}>
          Eva 3D Model Unavailable
        </p>
        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Could not load <code>{config.modelUrl}</code>.
        </p>
      </div>
    </div>
  );

  if (!webglSupported || modelMissing) {
    return fallbackView;
  }

  const shouldAnimate = animationsEnabled && !reducedMotion && inView && tabVisible;

  return (
    <ModelErrorBoundary fallback={fallbackView}>
      <div
        ref={containerRef}
        className="hero-3d-canvas-wrap"
        aria-label="Interactive Eva 3D robot"
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
        }}
      >
        <Canvas
          shadows
          frameloop={shouldAnimate ? 'always' : 'demand'}
          dpr={[1, isMobile ? 1.25 : 1.75]}
          camera={{ position: [0, 0.08, 3.1], fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight
            position={[4, 6, 5]}
            intensity={1.7}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight position={[-4, 3, -3]} intensity={0.9} />
          <Environment preset="studio" />
          <Suspense fallback={null}>
            <EvaModelMesh
              config={config}
              animationsEnabled={animationsEnabled}
              reducedMotion={reducedMotion}
              globalPointerRef={globalPointerRef}
              hoveredRef={hoveredRef}
            />
            <ContactShadows position={[0, -0.96, 0]} opacity={0.38} scale={4.2} blur={2.2} />
          </Suspense>
          <OrbitControls
            target={[0, 0, 0]}
            enableZoom={false}
            enablePan={false}
            minPolarAngle={1.4}
            maxPolarAngle={1.65}
          />
        </Canvas>
      </div>
    </ModelErrorBoundary>
  );
};

export const EvaHero3D = memo(EvaHero3DInner);
export default EvaHero3D;