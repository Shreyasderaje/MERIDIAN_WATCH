import { Environment, Lightformer } from "@react-three/drei";

/** Offline light-studio: bright softboxes baked into a PMREM env for true PBR reflections. */
export function LightStudio() {
  return (
    <Environment resolution={256}>
      <group>
        {/* key softbox, warm */}
        <Lightformer
          form="rect"
          intensity={5.5}
          color="#fff3dc"
          position={[4, 5, 4]}
          scale={[6, 4, 1]}
          onUpdate={(s) => s.lookAt(0, 0, 0)}
        />
        {/* fill, cool steel */}
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#c9d8ea"
          position={[-6, 2, 2]}
          scale={[5, 3, 1]}
          onUpdate={(s) => s.lookAt(0, 0, 0)}
        />
        {/* rim behind — makes polished edges sing */}
        <Lightformer
          form="rect"
          intensity={7}
          color="#ffe9c4"
          position={[0, 3, -6]}
          scale={[8, 3, 1]}
          onUpdate={(s) => s.lookAt(0, 0, 0)}
        />
        {/* low bounce */}
        <Lightformer
          form="circle"
          intensity={1.4}
          color="#e8d9bd"
          position={[0, -5, 2]}
          scale={[6, 6, 1]}
          onUpdate={(s) => s.lookAt(0, 0, 0)}
        />
        {/* top strip */}
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#ffffff"
          position={[0, 7, 0]}
          scale={[10, 1.2, 1]}
          onUpdate={(s) => s.lookAt(0, 0, 0)}
        />
      </group>
    </Environment>
  );
}
