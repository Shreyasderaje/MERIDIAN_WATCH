import * as THREE from "three";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox, useCursor } from "@react-three/drei";
import { useAtelier } from "../store";
import { caseById, dialById, COMPLICATIONS } from "../watchData";
import { makeDialTexture, makeSubdialTexture, makeDateTexture } from "./textures";
import { Strap } from "./Strap";

type HoverId = "date" | "smallseconds" | "gmt" | null;

/* ---------------- instanced coin-edge knurling ---------------- */

function KnurlRing({
  radius,
  count,
  z,
  args,
  material,
}: {
  radius: number;
  count: number;
  z: number;
  args: [number, number, number];
  material: THREE.Material;
}) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      e.set(0, 0, a);
      q.setFromEuler(e);
      p.set(Math.cos(a) * radius, Math.sin(a) * radius, z);
      m.compose(p, q, one);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [radius, count, z]);
  return (
    <instancedMesh ref={ref} args={[undefined as never, undefined as never, count]} material={material} castShadow>
      <boxGeometry args={args} />
    </instancedMesh>
  );
}

/* ---------------- live hand sweep (user's local time) ---------------- */

function useTimeSweep(refs: {
  hour: React.RefObject<THREE.Group | null>;
  min: React.RefObject<THREE.Group | null>;
  sec: React.RefObject<THREE.Group | null>;
  gmt: React.RefObject<THREE.Group | null>;
  subSec: React.RefObject<THREE.Group | null>;
}) {
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    const h24 = d.getHours() + m / 60;
    const TAU = Math.PI * 2;
    if (refs.hour.current) refs.hour.current.rotation.z = -(h / 12) * TAU;
    if (refs.min.current) refs.min.current.rotation.z = -(m / 60) * TAU;
    if (refs.sec.current) refs.sec.current.rotation.z = -(s / 60) * TAU;
    if (refs.subSec.current) refs.subSec.current.rotation.z = -(s / 60) * TAU;
    if (refs.gmt.current) refs.gmt.current.rotation.z = -(h24 / 24) * TAU;
  });
}

/* ---------------- tooltip ---------------- */

function Tip({ pos, label }: { pos: [number, number, number]; label: string }) {
  return (
    <Html position={pos} center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
      <div className="mr-tip fade-in">{label}</div>
    </Html>
  );
}

/* ================================================================== */

export function WatchModel() {
  const caseId = useAtelier((s) => s.caseId);
  const dialId = useAtelier((s) => s.dialId);
  const comps = useAtelier((s) => s.comps);
  const pulseKey = useAtelier((s) => s.pulseKey);

  const finish = caseById(caseId);
  const dial = dialById(dialId);

  const [hover, setHover] = useState<HoverId>(null);
  useCursor(hover !== null);

  /* ---- materials ---- */
  const caseMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: finish.color,
        metalness: finish.metalness,
        roughness: finish.roughness,
        envMapIntensity: 1.2,
      }),
    [finish]
  );
  const polishedMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: finish.color,
        metalness: 1,
        roughness: Math.max(0.07, finish.roughness * 0.45),
        envMapIntensity: 1.5,
      }),
    [finish]
  );
  useEffect(
    () => () => {
      caseMat.dispose();
      polishedMat.dispose();
    },
    [caseMat, polishedMat]
  );

  const dialTex = useMemo(() => makeDialTexture(dial.base, dial.deep, dial.text), [dial]);
  const subTex = useMemo(() => makeSubdialTexture(dial.deep, dial.text), [dial]);
  const dateTex = useMemo(() => makeDateTexture(), []);
  useEffect(
    () => () => {
      dialTex.dispose();
      subTex.dispose();
      dateTex.dispose();
    },
    [dialTex, subTex, dateTex]
  );

  /* ---- glow materials for complications ---- */
  const dateFrameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: finish.color,
        metalness: 1,
        roughness: 0.15,
        emissive: new THREE.Color(dial.accent),
        emissiveIntensity: 0,
      }),
    [finish, dial]
  );
  const ssRingMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: finish.color,
        metalness: 1,
        roughness: 0.18,
        emissive: new THREE.Color(dial.accent),
        emissiveIntensity: 0,
      }),
    [finish, dial]
  );
  const gmtMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#4a7fbf",
        metalness: 0.95,
        roughness: 0.2,
        emissive: new THREE.Color("#8ab8ff"),
        emissiveIntensity: 0.08,
      }),
    []
  );
  const haloDateMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: dial.accent,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [dial]
  );
  const haloSsMat = useMemo(() => haloDateMat.clone(), [haloDateMat]);
  const haloGmtMat = useMemo(() => haloDateMat.clone(), [haloDateMat]);
  useEffect(
    () => () => {
      dateFrameMat.dispose();
      ssRingMat.dispose();
      gmtMat.dispose();
      haloDateMat.dispose();
      haloSsMat.dispose();
      haloGmtMat.dispose();
    },
    [dateFrameMat, ssRingMat, gmtMat, haloDateMat, haloSsMat, haloGmtMat]
  );

  /* ---- animated glow drive ---- */
  const glowPairs: [boolean, THREE.MeshStandardMaterial, THREE.MeshBasicMaterial][] = [
    [hover === "date", dateFrameMat, haloDateMat],
    [hover === "smallseconds", ssRingMat, haloSsMat],
    [hover === "gmt", gmtMat, haloGmtMat],
  ];
  useFrame((_, dt) => {
    for (const [on, mat, halo] of glowPairs) {
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, on ? 1.7 : mat === gmtMat ? 0.08 : 0, 9, dt);
      halo.opacity = THREE.MathUtils.damp(halo.opacity, on ? 0.55 : 0, 9, dt);
    }
  });

  /* ---- hand refs + sweep ---- */
  const hourRef = useRef<THREE.Group | null>(null);
  const minRef = useRef<THREE.Group | null>(null);
  const secRef = useRef<THREE.Group | null>(null);
  const gmtRef = useRef<THREE.Group | null>(null);
  const subSecRef = useRef<THREE.Group | null>(null);
  useTimeSweep({ hour: hourRef, min: minRef, sec: secRef, gmt: gmtRef, subSec: subSecRef });

  /* ---- config-change pulse ---- */
  const rootRef = useRef<THREE.Group | null>(null);
  const amp = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    amp.current = 1;
  }, [pulseKey]);
  useFrame((state, dt) => {
    if (!rootRef.current) return;
    amp.current *= Math.exp(-4.2 * dt);
    const w = Math.sin(state.clock.elapsedTime * 26) * amp.current;
    rootRef.current.scale.setScalar(1 + w * 0.016);
    rootRef.current.rotation.z = w * 0.012;
  });

  /* ---- markers ---- */
  const skip = new Set<number>();
  if (comps.date) skip.add(3);
  if (comps.smallseconds) skip.add(6);

  const onOver = (id: Exclude<HoverId, null>) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setHover(id);
  };
  const onOut = () => setHover(null);

  const tipOf = (id: string) => COMPLICATIONS.find((c) => c.id === id)?.tip ?? "";

  return (
    <group ref={rootRef}>
      {/* ============ CASE ============ */}
      <mesh material={caseMat} castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]}>
        <cylinderGeometry args={[1.02, 0.98, 0.42, 72]} />
      </mesh>
      {/* bezel stack */}
      <mesh material={polishedMat} castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.21]}>
        <cylinderGeometry args={[1.07, 1.03, 0.15, 72]} />
      </mesh>
      <mesh material={polishedMat} position={[0, 0, 0.285]}>
        <torusGeometry args={[0.985, 0.075, 24, 96]} />
      </mesh>
      <KnurlRing radius={1.075} count={96} z={0.21} args={[0.018, 0.05, 0.13]} material={caseMat} />
      {/* rehaut ring */}
      <mesh material={polishedMat} position={[0, 0, 0.12]}>
        <torusGeometry args={[0.9, 0.02, 12, 72]} />
      </mesh>
      {/* caseback */}
      <mesh material={caseMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.29]}>
        <cylinderGeometry args={[0.88, 0.86, 0.07, 64]} />
      </mesh>
      <mesh material={polishedMat} position={[0, 0, -0.33]}>
        <torusGeometry args={[0.55, 0.016, 12, 64]} />
      </mesh>
      <mesh position={[0, 0, -0.331]} rotation={[0, 0, 0]}>
        <circleGeometry args={[0.54, 48]} />
        <meshStandardMaterial color="#181410" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* crown at 3 */}
      <group position={[1.15, 0, -0.03]}>
        <mesh material={caseMat} castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.085, 0.085, 0.14, 32]} />
        </mesh>
        {[ -0.045, 0, 0.045].map((dx) => (
          <mesh key={dx} material={polishedMat} position={[dx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.087, 0.011, 10, 32]} />
          </mesh>
        ))}
        <mesh material={polishedMat} position={[0.085, 0, 0]} scale={[0.55, 1, 1]}>
          <sphereGeometry args={[0.06, 24, 16]} />
        </mesh>
      </group>

      {/* lugs */}
      {([1, -1] as const).map((sy) =>
        ([1, -1] as const).map((sx) => (
          <RoundedBox
            key={`${sx}${sy}`}
            args={[0.21, 0.44, 0.2]}
            radius={0.05}
            smoothness={3}
            position={[sx * 0.52, sy * 0.9, -0.06]}
            rotation={[-sy * 0.26, 0, 0]}
            material={caseMat}
            castShadow
          />
        ))
      )}

      {/* ============ DIAL ============ */}
      <group>
        <mesh position={[0, 0, 0.02]}>
          <circleGeometry args={[0.9, 96]} />
          <meshPhysicalMaterial
            map={dialTex}
            roughness={0.4}
            metalness={0.08}
            clearcoat={0.55}
            clearcoatRoughness={0.3}
            envMapIntensity={0.8}
          />
        </mesh>

        {/* applied markers */}
        {Array.from({ length: 12 }).map((_, i) => {
          if (skip.has(i)) return null;
          const a = (i / 12) * Math.PI * 2;
          const r = 0.72;
          return (
            <group key={i} position={[Math.sin(a) * r, Math.cos(a) * r, 0.035]} rotation={[0, 0, -a]}>
              {i === 0 ? (
                <>
                  <mesh material={polishedMat} position={[-0.048, 0, 0]}>
                    <boxGeometry args={[0.048, 0.17, 0.02]} />
                  </mesh>
                  <mesh material={polishedMat} position={[0.048, 0, 0]}>
                    <boxGeometry args={[0.048, 0.17, 0.02]} />
                  </mesh>
                </>
              ) : (
                <mesh material={polishedMat}>
                  <boxGeometry args={[0.055, 0.17, 0.02]} />
                </mesh>
              )}
            </group>
          );
        })}

        {/* ---- complication: date at 3 ---- */}
        {comps.date && (
          <group position={[0.56, 0, 0.032]} onPointerOver={onOver("date")} onPointerOut={onOut}>
            <mesh material={dateFrameMat}>
              <boxGeometry args={[0.235, 0.175, 0.026]} />
            </mesh>
            <mesh position={[0, 0, 0.015]}>
              <planeGeometry args={[0.185, 0.125]} />
              <meshBasicMaterial map={dateTex} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.03]} material={haloDateMat}>
              <circleGeometry args={[0.19, 32]} />
            </mesh>
            {hover === "date" && <Tip pos={[0, 0.24, 0.05]} label={tipOf("date")} />}
          </group>
        )}

        {/* ---- complication: small seconds at 6 ---- */}
        {comps.smallseconds && (
          <group position={[0, -0.52, 0.028]} onPointerOver={onOver("smallseconds")} onPointerOut={onOut}>
            <mesh position={[0, 0, 0.002]}>
              <circleGeometry args={[0.215, 48]} />
              <meshStandardMaterial map={subTex} roughness={0.55} metalness={0.1} />
            </mesh>
            <mesh material={ssRingMat}>
              <torusGeometry args={[0.215, 0.013, 12, 64]} />
            </mesh>
            <group ref={subSecRef} position={[0, 0, 0.022]}>
              <mesh position={[0, 0.07, 0]}>
                <boxGeometry args={[0.014, 0.185, 0.008]} />
                <meshStandardMaterial color={dial.text} metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.004]}>
                <cylinderGeometry args={[0.02, 0.02, 0.012, 16]} />
                <primitive object={caseMat} attach="material" />
              </mesh>
            </group>
            <mesh position={[0, 0, 0.04]} material={haloSsMat}>
              <circleGeometry args={[0.27, 32]} />
            </mesh>
            {hover === "smallseconds" && <Tip pos={[0, 0.4, 0.05]} label={tipOf("smallseconds")} />}
          </group>
        )}
      </group>

      {/* ============ HANDS ============ */}
      {/* GMT hand (24h) */}
      {comps.gmt && (
        <group ref={gmtRef} position={[0, 0, 0.05]} onPointerOver={onOver("gmt")} onPointerOut={onOut}>
          <mesh material={gmtMat} position={[0, 0.26, 0]}>
            <boxGeometry args={[0.028, 0.62, 0.014]} />
          </mesh>
          <mesh material={gmtMat} position={[0, 0.6, 0]}>
            <boxGeometry args={[0.075, 0.13, 0.014]} />
          </mesh>
          {/* generous invisible hit area */}
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[0.22, 0.85, 0.09]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {hover === "gmt" && <Tip pos={[0.16, 0.52, 0.1]} label={tipOf("gmt")} />}
        </group>
      )}
      {comps.gmt && (
        <mesh position={[0, 0, 0.045]} material={haloGmtMat}>
          <circleGeometry args={[0.16, 32]} />
        </mesh>
      )}

      {/* hour hand */}
      <group ref={hourRef} position={[0, 0, 0.072]}>
        <mesh material={polishedMat} position={[0, 0.2, 0]}>
          <boxGeometry args={[0.085, 0.5, 0.02]} />
        </mesh>
        <mesh material={polishedMat} position={[0, -0.08, 0]}>
          <boxGeometry args={[0.06, 0.16, 0.02]} />
        </mesh>
      </group>
      {/* minute hand */}
      <group ref={minRef} position={[0, 0, 0.098]}>
        <mesh material={polishedMat} position={[0, 0.3, 0]}>
          <boxGeometry args={[0.062, 0.76, 0.016]} />
        </mesh>
        <mesh material={polishedMat} position={[0, -0.1, 0]}>
          <boxGeometry args={[0.05, 0.2, 0.016]} />
        </mesh>
      </group>
      {/* sweeping seconds hand */}
      <group ref={secRef} position={[0, 0, 0.122]}>
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[0.018, 0.84, 0.01]} />
          <meshStandardMaterial color={dial.accent} metalness={0.6} roughness={0.3} emissive={dial.accent} emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[0.05, 0.22, 0.01]} />
          <meshStandardMaterial color={dial.accent} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.715, 0]}>
          <circleGeometry args={[0.035, 24]} />
          <meshStandardMaterial color={dial.accent} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      {/* center stack */}
      <mesh material={polishedMat} position={[0, 0, 0.125]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.05, 0.05, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.153]}>
        <circleGeometry args={[0.02, 20]} />
        <meshStandardMaterial color={dial.accent} metalness={0.7} roughness={0.25} />
      </mesh>

      {/* ============ CRYSTAL ============ */}
      <mesh position={[0, 0, 0.295]} scale={[1, 1, 0.145]}>
        <sphereGeometry args={[0.955, 64, 32]} />
        <meshPhysicalMaterial
          transmission={1}
          thickness={0.35}
          roughness={0.045}
          ior={1.52}
          clearcoat={1}
          clearcoatRoughness={0.06}
          envMapIntensity={1.3}
          transparent
          opacity={0.98}
        />
      </mesh>

      {/* ============ STRAP ============ */}
      <Strap />
    </group>
  );
}
