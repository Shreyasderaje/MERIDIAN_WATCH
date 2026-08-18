import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useAtelier } from "./store";
import { WatchModel } from "./three/WatchModel";
import { LightStudio } from "./three/LightStudio";

/* small inline icons */
const CamIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);
const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
const ShotIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
  </svg>
);

function ArSceneContents() {
  const { gl } = useThree();
  useEffect(() => {
    gl.setClearColor(0x000000, 0);
  }, [gl]);
  return (
    <Suspense fallback={null}>
      <LightStudio />
      <ambientLight intensity={0.35} />
      <group rotation={[0.52, 0, -0.14]} scale={0.92} position={[0, 0.35, 0]}>
        <WatchModel />
      </group>
    </Suspense>
  );
}

export function ARView() {
  const setMode = useAtelier((s) => s.setMode);

  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [status, setStatus] = useState<"starting" | "live" | "error">("starting");
  const [errMsg, setErrMsg] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [ghost, setGhost] = useState(100);
  const [flash, setFlash] = useState(false);
  const dragging = useRef<{ dx: number; dy: number } | null>(null);

  /* ---- camera ---- */
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => undefined);
        }
        setStatus("live");
      } catch (e) {
        if (!cancelled) {
          setStatus("error");
          setErrMsg(
            e instanceof DOMException && e.name === "NotAllowedError"
              ? "Camera access was denied. Allow camera permissions and try again."
              : "No camera could be started on this device."
          );
        }
      }
    })();
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /* centre the watch once we know the viewport */
  useEffect(() => {
    if (status !== "live" || pos) return;
    const el = wrapRef.current;
    if (el) setPos({ x: el.clientWidth / 2, y: el.clientHeight * 0.56 });
  }, [status, pos]);

  const baseSize = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return 480;
    return Math.min(el.clientWidth, el.clientHeight) * 0.78;
  }, []);

  /* ---- drag ---- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pos) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragging.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setPos({ x: e.clientX - dragging.current.dx, y: e.clientY - dragging.current.dy });
  };
  const onPointerUp = () => (dragging.current = null);
  const onWheel = (e: React.WheelEvent) => {
    setScale((s) => Math.min(2.2, Math.max(0.45, s * (1 - e.deltaY * 0.0012))));
  };

  /* ---- snapshot ---- */
  const snapshot = () => {
    const wrap = wrapRef.current;
    const video = videoRef.current;
    const gl = glCanvasRef.current;
    if (!wrap || !video || !gl || !pos) return;
    const W = wrap.clientWidth;
    const H = wrap.clientHeight;
    const out = document.createElement("canvas");
    out.width = W * 2;
    out.height = H * 2;
    const ctx = out.getContext("2d")!;
    ctx.scale(2, 2);

    // mirrored, cover-fit video frame
    const vw = video.videoWidth || 1280;
    const vh = video.videoHeight || 720;
    const sc = Math.max(W / vw, H / vh);
    const dw = vw * sc;
    const dh = vh * sc;
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();

    // watch overlay
    const size = baseSize() * scale;
    ctx.globalAlpha = ghost / 100;
    ctx.drawImage(gl, pos.x - size / 2, pos.y - size / 2, size, size);
    ctx.globalAlpha = 1;

    // signature
    ctx.fillStyle = "rgba(236,229,216,0.9)";
    ctx.font = "500 13px Archivo, sans-serif";
    ctx.fillText("MERIDIAN — wrist try-on", 16, H - 16);

    setFlash(true);
    window.setTimeout(() => setFlash(false), 260);
    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "meridian-try-on.png";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, "image/png");
  };

  const size = baseSize();

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-black">
      {/* camera feed (mirrored) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 h-full w-full object-cover"
        style={{ transform: "scaleX(-1)" }}
      />
      {/* subtle grade over the feed */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(10,9,12,0.55) 100%)" }} />

      {/* wrist guide */}
      {status === "live" && (
        <svg className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-25" width="520" height="300" viewBox="0 0 520 300">
          <ellipse cx="260" cy="150" rx="238" ry="92" fill="none" stroke="#ecd39a" strokeWidth="1.2" strokeDasharray="5 9" />
          <text x="260" y="272" textAnchor="middle" fill="#ecd39a" fontSize="11" letterSpacing="3" fontFamily="Archivo, sans-serif">
            ALIGN OVER YOUR WRIST
          </text>
        </svg>
      )}

      {/* draggable watch overlay */}
      {status === "live" && pos && (
        <div
          className="absolute touch-none"
          style={{
            left: pos.x,
            top: pos.y,
            width: size,
            height: size,
            transform: `translate(-50%, -50%) scale(${scale})`,
            opacity: ghost / 100,
            cursor: dragging.current ? "grabbing" : "grab",
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onDoubleClick={() => {
            const el = wrapRef.current;
            if (el) setPos({ x: el.clientWidth / 2, y: el.clientHeight * 0.56 });
          }}
          title="Drag to position · scroll to resize · double-click to re-centre"
        >
          <Canvas
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
            camera={{ position: [0, 0, 5.4], fov: 34 }}
            dpr={[1, 1.75]}
            style={{ background: "transparent", pointerEvents: "none" }}
            onCreated={({ gl }) => {
              glCanvasRef.current = gl.domElement;
            }}
          >
            <ArSceneContents />
          </Canvas>
        </div>
      )}

      {/* status chrome */}
      {status === "live" && (
        <>
          <div className="absolute left-4 top-4 flex items-center gap-2 border border-line bg-panel/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-ink2 backdrop-blur-sm">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-ember" style={{ animation: "pulse-dot 1.6s ease infinite" }} />
            Live mirror · webcam
          </div>

          <div className="absolute bottom-5 left-1/2 w-[min(680px,92vw)] -translate-x-1/2 border border-line bg-panel/92 p-4 backdrop-blur-md rise-in">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="min-w-[150px] flex-1">
                <div className="mb-1.5 flex justify-between text-[9px] uppercase tracking-[0.2em] text-muted">
                  <span>Watch size</span>
                  <span className="text-brass tabular-nums">{Math.round(scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={220}
                  value={Math.round(scale * 100)}
                  onChange={(e) => setScale(Number(e.target.value) / 100)}
                  className="mr-range"
                  style={{ "--fill": `${((scale * 100 - 45) / 175) * 100}%` } as React.CSSProperties}
                />
              </div>
              <div className="min-w-[150px] flex-1">
                <div className="mb-1.5 flex justify-between text-[9px] uppercase tracking-[0.2em] text-muted">
                  <span>Ghosting</span>
                  <span className="text-brass tabular-nums">{ghost}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={ghost}
                  onChange={(e) => setGhost(Number(e.target.value))}
                  className="mr-range"
                  style={{ "--fill": `${((ghost - 35) / 65) * 100}%` } as React.CSSProperties}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={snapshot}
                  className="flex items-center gap-2 bg-brass px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-bg transition hover:bg-brasshi active:translate-y-px"
                >
                  <ShotIcon /> Snapshot
                </button>
                <button
                  onClick={() => setMode("studio")}
                  className="flex items-center gap-2 border border-line2 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink2 transition hover:border-brass hover:text-brass"
                >
                  <XIcon /> Studio
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-[10px] tracking-wide text-muted">
              Drag the watch onto your wrist · scroll to resize · double-click to re-centre. Hands run on your local time.
            </p>
          </div>
        </>
      )}

      {status === "starting" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 border border-line bg-panel px-8 py-6">
            <span className="text-brass"><CamIcon /></span>
            <p className="text-[11px] uppercase tracking-[0.25em] text-ink2">Starting camera…</p>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg/80">
          <div className="max-w-sm border border-line bg-panel p-6 rise-in">
            <p className="font-display text-xl text-ink">Camera unavailable</p>
            <p className="mt-2 text-sm leading-relaxed text-ink2">{errMsg}</p>
            <button
              onClick={() => setMode("studio")}
              className="mt-4 bg-brass px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-bg transition hover:bg-brasshi"
            >
              Back to the studio
            </button>
          </div>
        </div>
      )}

      {/* shutter flash */}
      <div className="pointer-events-none absolute inset-0 bg-white transition-opacity duration-200" style={{ opacity: flash ? 0.85 : 0 }} />
    </div>
  );
}
