import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useAtelier } from "../store";
import { caseById, LEATHER_COLORS, RUBBER_COLORS } from "../watchData";

/* ------------------------------------------------------------------ */
/*  Geometry layout — strap drapes around a virtual wrist cylinder    */
/* ------------------------------------------------------------------ */

const RW = 2.7; // virtual wrist radius

export interface SegLayout {
  pos: [number, number, number];
  rotX: number;
  w: number;
  len: number;
}

export interface StrapSpec {
  type: "leather" | "rubber" | "bracelet";
  color: string;
  rough: number;
  metal: number;
}

interface BandLayout {
  segs: SegLayout[];
  tail: { pos: [number, number, number]; rotX: number; w: number };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function makeBand(dir: 1 | -1, type: StrapSpec["type"]): BandLayout {
  const bracelet = type === "bracelet";
  const start = Math.asin(Math.min(0.999, 0.98 / RW));
  const end = bracelet ? 1.78 : 1.9;
  const count = bracelet ? 13 : 9;
  const segs: SegLayout[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const th = start + (end - start) * t;
    segs.push({
      pos: [0, dir * RW * Math.sin(th), RW * (Math.cos(th) - 1)],
      rotX: -dir * th,
      w: lerp(0.84, 0.54, t),
      len: bracelet ? 0.26 : 0.4,
    });
  }
  const thE = end + (bracelet ? 0.06 : 0.05);
  const tan: [number, number, number] = [0, -Math.cos(thE), -Math.sin(thE)];
  const last = segs[count - 1];
  return {
    segs,
    tail: {
      pos: [
        last.pos[0] + tan[0] * 0.34,
        last.pos[1] + tan[1] * 0.34,
        last.pos[2] + tan[2] * 0.34,
      ],
      rotX: -dir * thE,
      w: last.w,
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Segment renderers                                                 */
/* ------------------------------------------------------------------ */

function LeatherSeg({ w, len, color, rough }: { w: number; len: number; color: string; rough: number }) {
  return (
    <RoundedBox args={[w, len, 0.09]} radius={0.028} smoothness={3}>
      <meshStandardMaterial color={color} roughness={rough} metalness={0} />
    </RoundedBox>
  );
}

function BraceletSeg({ w, len, color, rough }: { w: number; len: number; color: string; rough: number }) {
  const side = w * 0.28;
  return (
    <group>
      <RoundedBox args={[w * 0.4, len, 0.07]} radius={0.014} smoothness={2}>
        <meshStandardMaterial color={color} roughness={rough * 0.7} metalness={1} />
      </RoundedBox>
      <RoundedBox args={[side, len, 0.062]} radius={0.012} smoothness={2} position={[-(w / 2 - side / 2), 0, 0]}>
        <meshStandardMaterial color={color} roughness={rough} metalness={1} />
      </RoundedBox>
      <RoundedBox args={[side, len, 0.062]} radius={0.012} smoothness={2} position={[w / 2 - side / 2, 0, 0]}>
        <meshStandardMaterial color={color} roughness={rough} metalness={1} />
      </RoundedBox>
    </group>
  );
}

function Band({
  layout,
  spec,
  finishColor,
  refs,
  side,
  enter,
}: {
  layout: BandLayout;
  spec: StrapSpec;
  finishColor: string;
  refs: React.MutableRefObject<(THREE.Group | null)[]>;
  side: 1 | -1;
  enter: boolean; // entering bands mount collapsed; the swap driver grows them in
}) {
  const Seg = spec.type === "bracelet" ? BraceletSeg : LeatherSeg;
  const th = spec.type === "rubber" ? 0.1 : spec.type === "bracelet" ? 0.07 : 0.09;
  const initScale = enter ? 0.0001 : 1;
  return (
    <group>
      {layout.segs.map((s, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={s.pos}
          rotation={[s.rotX, 0, 0]}
          scale={initScale}
        >
          <Seg w={s.w} len={s.len} color={spec.color} rough={spec.rough} />
          {/* keeper loop near the case on the 12-side band */}
          {side === 1 && i === 1 && spec.type !== "bracelet" && (
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.45, 1, (s.w * 1.45) / (th + 0.05)]}>
              <torusGeometry args={[(s.w / 2) * 0.72 + 0.035, 0.018, 10, 28]} />
              <meshStandardMaterial color={spec.color} roughness={spec.rough * 0.8} metalness={0} />
            </mesh>
          )}
        </group>
      ))}
      {/* tail hardware on the 6-side band */}
      {side === -1 && (
        <group
          ref={(el) => {
            refs.current[layout.segs.length] = el;
          }}
          position={layout.tail.pos}
          rotation={[layout.tail.rotX, 0, 0]}
          scale={initScale}
        >
          {spec.type === "bracelet" ? (
            <RoundedBox args={[layout.tail.w * 0.94, 0.62, 0.075]} radius={0.02} smoothness={2}>
              <meshStandardMaterial color={spec.color} roughness={spec.rough * 0.6} metalness={1} />
            </RoundedBox>
          ) : (
            <group>
              <RoundedBox args={[layout.tail.w * 1.08, 0.3, 0.05]} radius={0.012} smoothness={2}>
                <meshStandardMaterial color={finishColor} roughness={0.16} metalness={1} />
              </RoundedBox>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.013, 0.013, layout.tail.w * 0.92, 10]} />
                <meshStandardMaterial color={finishColor} roughness={0.14} metalness={1} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Swap animation controller                                         */
/* ------------------------------------------------------------------ */

export function Strap() {
  const caseId = useAtelier((s) => s.caseId);
  const strapTypeId = useAtelier((s) => s.strapTypeId);
  const strapColorId = useAtelier((s) => s.strapColorId);

  const finish = caseById(caseId);
  const palette = strapTypeId === "rubber" ? RUBBER_COLORS : LEATHER_COLORS;
  const sc = palette.find((c) => c.id === strapColorId) ?? palette[0];

  const spec: StrapSpec = useMemo(
    () => ({
      type: strapTypeId as StrapSpec["type"],
      color: strapTypeId === "bracelet" ? finish.color : sc.color,
      rough: strapTypeId === "bracelet" ? 0.26 : sc.rough,
      metal: strapTypeId === "bracelet" ? 1 : 0,
    }),
    [strapTypeId, strapColorId, caseId]
  );
  const specKey = `${spec.type}|${spec.color}`;

  const [bands, setBands] = useState<{ enter: StrapSpec; exit: StrapSpec | null }>({
    enter: spec,
    exit: null,
  });
  const keyRef = useRef(specKey);
  const phase = useRef<"idle" | "exit" | "enter">("idle");
  const clock = useRef(0);

  useEffect(() => {
    if (keyRef.current !== specKey) {
      keyRef.current = specKey;
      setBands((b) => ({ enter: spec, exit: b.enter }));
      phase.current = "exit";
      clock.current = 0;
    }
  }, [specKey, spec]);

  const enterLayoutTop = useMemo(() => makeBand(1, bands.enter.type), [bands.enter]);
  const enterLayoutBot = useMemo(() => makeBand(-1, bands.enter.type), [bands.enter]);
  const exitLayoutTop = useMemo(() => (bands.exit ? makeBand(1, bands.exit.type) : null), [bands.exit]);
  const exitLayoutBot = useMemo(() => (bands.exit ? makeBand(-1, bands.exit.type) : null), [bands.exit]);

  const enterTop = useRef<(THREE.Group | null)[]>([]);
  const enterBot = useRef<(THREE.Group | null)[]>([]);
  const exitTop = useRef<(THREE.Group | null)[]>([]);
  const exitBot = useRef<(THREE.Group | null)[]>([]);

  useFrame((_, dt) => {
    if (phase.current === "idle") return;
    clock.current += dt;

    const drive = (
      refs: React.MutableRefObject<(THREE.Group | null)[]>,
      layout: BandLayout | null,
      p: number,
      dir: "in" | "out"
    ) => {
      if (!layout) return;
      const n = layout.segs.length;
      for (let i = 0; i <= n; i++) {
        const g = refs.current[i];
        if (!g) continue;
        const base = i < n ? layout.segs[i] : layout.tail;
        const pi = clamp01(p * 1.5 - Math.min(i, n - 1) * 0.055);
        const e = easeOutCubic(pi);
        const scl = Math.max(0.0001, dir === "out" ? 1 - e : e);
        g.scale.setScalar(scl);
        g.position.set(
          base.pos[0],
          base.pos[1],
          base.pos[2] - (dir === "out" ? e * 0.55 : (1 - e) * 0.25)
        );
        g.rotation.set(base.rotX + (dir === "out" ? e * 0.7 : 0), 0, 0);
      }
    };

    if (phase.current === "exit") {
      const p = Math.min(clock.current / 0.36, 1);
      drive(exitTop, exitLayoutTop, p, "out");
      drive(exitBot, exitLayoutBot, p, "out");
      if (p >= 1) {
        phase.current = "enter";
        clock.current = 0;
      }
    } else {
      const p = Math.min(clock.current / 0.5, 1);
      drive(enterTop, enterLayoutTop, p, "in");
      drive(enterBot, enterLayoutBot, p, "in");
      if (p >= 1) {
        phase.current = "idle";
        setBands((b) => ({ enter: b.enter, exit: null }));
      }
    }
  });

  return (
    <group>
      {bands.exit && exitLayoutTop && exitLayoutBot && (
        <group>
          <Band layout={exitLayoutTop} spec={bands.exit} finishColor={finish.color} refs={exitTop} side={1} enter={false} />
          <Band layout={exitLayoutBot} spec={bands.exit} finishColor={finish.color} refs={exitBot} side={-1} enter={false} />
        </group>
      )}
      <Band layout={enterLayoutTop} spec={bands.enter} finishColor={finish.color} refs={enterTop} side={1} enter={phase.current !== "idle"} />
      <Band layout={enterLayoutBot} spec={bands.enter} finishColor={finish.color} refs={enterBot} side={-1} enter={phase.current !== "idle"} />
    </group>
  );
}
