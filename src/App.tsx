import { useEffect, useState } from "react";
import { useAtelier } from "./store";
import { dialById } from "./watchData";
import { StudioScene } from "./three/StudioScene";
import { ARView } from "./ARView";
import { ConfigPanel, SpecPanel, HintBar } from "./panels";

/* ---------------- wordmark (hands frozen at 10:08, as tradition demands) ---------------- */

function Mark() {
  return (
    <svg width="30" height="30" viewBox="0 0 40 40" fill="none" className="shrink-0">
      <circle cx="20" cy="20" r="17" stroke="#c9a45c" strokeWidth="1.6" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={20 + Math.sin(a) * 14.5}
            y1={20 - Math.cos(a) * 14.5}
            x2={20 + Math.sin(a) * 16}
            y2={20 - Math.cos(a) * 16}
            stroke="#c9a45c"
            strokeWidth="1.2"
          />
        );
      })}
      <line x1="20" y1="20" x2="12.5" y2="15.5" stroke="#ece5d8" strokeWidth="2" strokeLinecap="round" />
      <line x1="20" y1="20" x2="27.5" y2="15" stroke="#ece5d8" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="20" cy="20" r="1.8" fill="#c9a45c" />
    </svg>
  );
}

/* ---------------- live local clock ---------------- */

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 200);
    return () => window.clearInterval(id);
  }, []);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").pop()?.replace("_", " ") ?? "local";
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-[9px] uppercase tracking-[0.25em] text-muted">{tz}</span>
      <span className="text-sm font-medium tabular-nums tracking-[0.12em] text-ink">
        {hh}:{mm}
        <span className="text-brass">:{ss}</span>
      </span>
    </div>
  );
}

/* ---------------- ambient background layers ---------------- */

function AmbientBackdrop() {
  const dialId = useAtelier((s) => s.dialId);
  const glow = dialById(dialId).glow;
  const ticks = Array.from({ length: 60 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* layered tinted light, re-tints with the dial */}
      <div
        className="absolute inset-0 transition-[background] duration-1000"
        style={{ background: `radial-gradient(75% 60% at 50% 40%, ${glow}26, transparent 72%)` }}
      />
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(55% 42% at 50% 78%, rgba(201,164,92,0.10), transparent 70%)" }}
      />
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 100% at 50% 50%, transparent 55%, rgba(5,5,7,0.75) 100%)" }} />
      <div className="absolute inset-0" style={{ animation: "glow-drift 26s ease-in-out infinite" }}>
        <div
          className="absolute left-[8%] top-[12%] h-[46vh] w-[46vh] rounded-full opacity-[0.07] blur-3xl transition-colors duration-1000"
          style={{ background: glow }}
        />
        <div className="absolute bottom-[6%] right-[6%] h-[38vh] w-[38vh] rounded-full bg-brass opacity-[0.05] blur-3xl" />
      </div>

      {/* giant rotating minute-track ring behind the watch */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg width="920" height="920" viewBox="0 0 920 920" className="opacity-[0.16]" style={{ animation: "ring-rotate 300s linear infinite" }}>
          {ticks.map((_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const major = i % 5 === 0;
            const r1 = major ? 402 : 420;
            return (
              <line
                key={i}
                x1={460 + Math.sin(a) * r1}
                y1={460 - Math.cos(a) * r1}
                x2={460 + Math.sin(a) * 438}
                y2={460 - Math.cos(a) * 438}
                stroke={major ? "#c9a45c" : "#5c5648"}
                strokeWidth={major ? 2.4 : 1}
              />
            );
          })}
        </svg>
      </div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg width="700" height="700" viewBox="0 0 700 700" className="opacity-[0.12]" style={{ animation: "ring-rotate-rev 200s linear infinite" }}>
          <circle cx="350" cy="350" r="330" fill="none" stroke="#8a7c5c" strokeWidth="1" strokeDasharray="2 10" />
        </svg>
      </div>

      {/* film grain */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}

/* ---------------- icons ---------------- */

const ArIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);
const BenchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7v5l3.5 2" />
  </svg>
);

/* ================================================================== */

export default function App() {
  const mode = useAtelier((s) => s.mode);
  const setMode = useAtelier((s) => s.setMode);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const panelFrame =
    "absolute top-3 bottom-3 z-30 w-[300px] border border-line bg-panel/95 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-md";

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-bg font-body text-ink">
      {/* ---------------- header ---------------- */}
      <header className="relative z-40 flex h-14 shrink-0 items-center justify-between border-b border-line bg-bg2/90 px-4 backdrop-blur-md lg:px-6">
        <div className="flex items-center gap-3">
          <Mark />
          <div className="leading-none">
            <p className="font-display text-[19px] font-medium tracking-[0.32em] text-ink">MERIDIAN</p>
            <p className="mt-1 text-[8.5px] uppercase tracking-[0.34em] text-muted">Atelier de configuration</p>
          </div>
        </div>

        <div className="flex items-center gap-3 lg:gap-5">
          <div className="hidden items-center gap-2.5 border-l border-line pl-4 sm:flex">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-patina" style={{ animation: "pulse-dot 2.4s ease infinite" }} />
            <LiveClock />
            <span className="hidden text-[9px] uppercase tracking-[0.2em] text-muted md:inline">— the hands on the dial match</span>
          </div>

          {/* mobile panel toggles */}
          <button
            onClick={() => {
              setLeftOpen((v) => !v);
              setRightOpen(false);
            }}
            className="border border-line px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink2 transition hover:border-brass hover:text-brass lg:hidden"
          >
            Configure
          </button>
          <button
            onClick={() => {
              setRightOpen((v) => !v);
              setLeftOpen(false);
            }}
            className="border border-line px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink2 transition hover:border-brass hover:text-brass lg:hidden"
          >
            Specs
          </button>

          <button
            onClick={() => setMode(mode === "ar" ? "studio" : "ar")}
            className={`flex items-center gap-2 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] transition-all duration-200 active:translate-y-px ${
              mode === "ar"
                ? "border border-brass bg-transparent text-brass hover:bg-brass/10"
                : "bg-brass text-bg hover:bg-brasshi"
            }`}
          >
            {mode === "ar" ? <BenchIcon /> : <ArIcon />}
            {mode === "ar" ? "Back to studio" : "Try on wrist"}
          </button>
        </div>
      </header>

      {/* ---------------- stage ---------------- */}
      <main className="relative flex-1 overflow-hidden">
        {mode === "studio" ? (
          <>
            <AmbientBackdrop />
            <div className="absolute inset-0">
              <StudioScene />
            </div>

            {/* vertical stage caption */}
            <div className="pointer-events-none absolute left-4 top-1/2 z-10 hidden -translate-y-1/2 xl:block" style={{ writingMode: "vertical-rl" }}>
              <p className="text-[9px] uppercase tracking-[0.5em] text-muted">Calibre MR·03 — sweeping at 4 Hz on your local time</p>
            </div>

            {/* left rail */}
            <aside
              className={`${panelFrame} left-3 transition-transform duration-300 ${
                leftOpen ? "translate-x-0" : "-translate-x-[115%]"
              } lg:translate-x-0`}
            >
              <div className="flex h-9 items-center justify-between border-b border-line px-5">
                <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-brass">Configuration</span>
                <button onClick={() => setLeftOpen(false)} className="text-muted hover:text-ink lg:hidden">✕</button>
              </div>
              <div className="h-[calc(100%-36px)]">
                <ConfigPanel />
              </div>
            </aside>

            {/* right rail */}
            <aside
              className={`${panelFrame} right-3 transition-transform duration-300 ${
                rightOpen ? "translate-x-0" : "translate-x-[115%]"
              } lg:translate-x-0`}
            >
              <div className="flex h-9 items-center justify-between border-b border-line px-5">
                <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-brass">Specification</span>
                <button onClick={() => setRightOpen(false)} className="text-muted hover:text-ink lg:hidden">✕</button>
              </div>
              <div className="h-[calc(100%-36px)]">
                <SpecPanel />
              </div>
            </aside>

            <HintBar onAr={() => setMode("ar")} />
          </>
        ) : (
          <ARView />
        )}
      </main>
    </div>
  );
}
