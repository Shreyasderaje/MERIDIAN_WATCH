import { Suspense, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls, Sparkles } from "@react-three/drei";
import { WatchModel } from "./WatchModel";
import { LightStudio } from "./LightStudio";

export function StudioScene() {
  const controls = useRef<any>(null);
  const idleTimer = useRef<number | undefined>(undefined);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [2.6, 1.0, 4.8], fov: 33 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[3.5, 4, 2.5]} intensity={1.1} color="#fff1dd" />

      <Suspense fallback={null}>
        <LightStudio />
        <group position={[0, 0.15, 0]}>
          <WatchModel />
        </group>
        <Sparkles count={90} scale={[9, 6, 5]} size={1.6} speed={0.22} opacity={0.3} color="#e8cd8f" position={[0, 0.4, -1]} />
        <ContactShadows position={[0, -1.62, 0]} opacity={0.5} scale={10} blur={2.6} far={4.2} resolution={512} color="#000000" />
      </Suspense>

      <OrbitControls
        ref={controls}
        target={[0, -0.35, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={2.7}
        maxDistance={8.5}
        minPolarAngle={0.3}
        maxPolarAngle={2.5}
        autoRotate
        autoRotateSpeed={0.55}
        onStart={() => {
          if (controls.current) controls.current.autoRotate = false;
          window.clearTimeout(idleTimer.current);
        }}
        onEnd={() => {
          window.clearTimeout(idleTimer.current);
          idleTimer.current = window.setTimeout(() => {
            if (controls.current) controls.current.autoRotate = true;
          }, 3200);
        }}
      />
    </Canvas>
  );
}
