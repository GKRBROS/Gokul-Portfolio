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
  globalPointerRef: React.MutableRefObject<{ x: number; y: number; lastMove: number }>;
  hoveredRef: React.MutableRefObject<boolean>;
}

const EvaModelMesh: React.FC<EvaMeshProps> = ({
  config,
  animationsEnabled,
  globalPointerRef,
  hoveredRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF(config.modelUrl);

  // Use gltf.scene directly so SkinnedMesh bindMatrix & boneInverses stay 100% intact
  const { normScale, normOffset, headBone, headRest } = useMemo(() => {
    const scene = gltf.scene;
    let foundHead: THREE.Object3D | undefined;

    scene.traverse((child) => {
      if (/^(plane|floor|ground)/i.test(child.name)) {
        child.visible = false;
      } else {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.frustumCulled = false;
        }
        if (child.name === 'mixamorig_Head') {
          foundHead = child;
        }
      }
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

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetSpan = 2.0;
    const s = targetSpan / maxDim;

    return {
      normScale: s,
      normOffset: new THREE.Vector3(-center.x * s, -center.y * s, -center.z * s),
      headBone: foundHead,
      headRest: foundHead ? foundHead.rotation.clone() : new THREE.Euler(),
    };
  }, [gltf.scene]);

  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(config.positionX, config.positionY, config.positionZ);
    groupRef.current.rotation.set(0, config.rotationY, 0);
  }, [config.positionX, config.positionY, config.positionZ, config.rotationY]);

  useFrame((state) => {
    if (!groupRef.current || !animationsEnabled) return;

    const t = state.clock.getElapsedTime();
    const pointerIdleMs = performance.now() - globalPointerRef.current.lastMove;
    const isCursorActive =
      config.pointerInteraction &&
      globalPointerRef.current.lastMove > 0 &&
      pointerIdleMs < 2000;

    // 1. Subtle whole-body hover + hover reaction
    const hoverLift = hoveredRef.current ? 0.05 : 0;
    const bobY = config.idleAnimation ? Math.sin(t * 1.7) * 0.045 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      config.positionY + bobY + hoverLift,
      0.07
    );

    // 2. Restrained whole-body turn toward cursor (or gentle idle sway)
    const bodyRotY = isCursorActive
      ? config.rotationY + globalPointerRef.current.x * 0.28
      : config.idleAnimation
        ? config.rotationY + Math.sin(t * 0.65) * 0.2
        : config.rotationY;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, bodyRotY, 0.06);

    // 3. Subtle relative head gaze (preserves original Mixamo rest pose)
    if (headBone) {
      const lookX = isCursorActive ? globalPointerRef.current.x : Math.sin(t * 0.85) * 0.35;
      const lookY = isCursorActive ? globalPointerRef.current.y : Math.sin(t * 1.2) * 0.12;
      headBone.rotation.y = THREE.MathUtils.lerp(
        headBone.rotation.y,
        headRest.y + lookX * 0.22,
        0.08
      );
      headBone.rotation.x = THREE.MathUtils.lerp(
        headBone.rotation.x,
        headRest.x - lookY * 0.14,
        0.08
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

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      globalPointerRef.current = { x: nx, y: ny, lastMove: performance.now() };
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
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
          frameloop={inView ? 'always' : 'demand'}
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
              globalPointerRef={globalPointerRef}
              hoveredRef={hoveredRef}
            />
            <ContactShadows position={[0, -1.04, 0]} opacity={0.38} scale={4.2} blur={2.2} />
          </Suspense>
          <OrbitControls target={[0, 0, 0]} enableZoom={false} enablePan={false} />
        </Canvas>
      </div>
    </ModelErrorBoundary>
  );
};

export const EvaHero3D = memo(EvaHero3DInner);
export default EvaHero3D;
