import { useEffect, useMemo, useRef, useState } from "react";
import { useAtelier } from "./store";
import {
  BASE_PRICE,
  CASE_FINISHES,
  COMPLICATIONS,
  DIALS,
  LEATHER_COLORS,
  RUBBER_COLORS,
  STRAP_TYPES,
  caseById,
  dialById,
  fmtEUR,
  referenceOf,
  specSheetText,
  strapColorOf,
  strapTypeById,
  totalPrice,
  type ConfigState,
} from "./watchData";

/* ---------------- atoms ---------------- */

export function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-5 py-5">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-display text-[13px] italic text-brass">{n}</span>
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-ink2">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Chip({
  selected,
  onClick,
  label,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`group relative h-9 w-9 shrink-0 rounded-full transition-all duration-200 ${
        selected ? "scale-110" : "hover:scale-110 hover:brightness-110"
      }`}
    >
      <span
        className={`absolute -inset-[3px] rounded-full border transition-all duration-200 ${
          selected ? "border-brass opacity-100" : "border-transparent opacity-0 group-hover:border-line2 group-hover:opacity-100"
        }`}
      />
      {children}
    </button>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      role="switch"
      aria-checked={on}
      className={`relative h-[18px] w-[36px] shrink-0 rounded-full border transition-colors duration-200 ${
        on ? "border-brass bg-brass/90" : "border-line2 bg-panel2"
      }`}
    >
      <span
        className={`absolute top-[2px] h-[12px] w-[12px] rounded-full transition-all duration-200 ${
          on ? "left-[19px] bg-bg" : "left-[3px] bg-muted"
        }`}
      />
    </button>
  );
}

/* ---------------- animated number ---------------- */

export function useAnimatedNumber(target: number, dur = 650) {
  const [val, setVal] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const from = shown.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * e;
      shown.current = v;
      setVal(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return val;
}

/* ---------------- configurator (left rail) ---------------- */

const cfgOf = (s: ReturnType<typeof useAtelier.getState>): ConfigState => ({
  caseId: s.caseId,
  dialId: s.dialId,
  strapTypeId: s.strapTypeId,
  strapColorId: s.strapColorId,
  comps: s.comps,
});

export function ConfigPanel() {
  const s = useAtelier();
  const finish = caseById(s.caseId);
  const dial = dialById(s.dialId);
  const stype = strapTypeById(s.strapTypeId);
  const palette = s.strapTypeId === "rubber" ? RUBBER_COLORS : LEATHER_COLORS;
  const scol = palette.find((c) => c.id === s.strapColorId) ?? palette[0];

  return (
    <div className="mr-scroll h-full overflow-y-auto">
      {/* CASE */}
      <Section n="01" title="Case · Metal">
        <div className="flex items-center gap-3">
          {CASE_FINISHES.map((c) => (
            <Chip key={c.id} selected={s.caseId === c.id} onClick={() => s.setCase(c.id)} label={`${c.label}${c.price ? ` (+${fmtEUR(c.price)})` : ""}`}>
              <span
                className="block h-full w-full rounded-full"
                style={{ background: `radial-gradient(circle at 32% 28%, ${c.swatch[0]}, ${c.swatch[1]} 58%, #0a0a0c 135%)` }}
              />
            </Chip>
          ))}
        </div>
        <div className="mt-3.5 flex items-baseline justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink">{finish.label}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">{finish.note}</p>
          </div>
          <span className="shrink-0 text-[11px] tabular-nums text-brass">{finish.price ? `+${fmtEUR(finish.price)}` : "included"}</span>
        </div>
      </Section>

      {/* DIAL */}
      <Section n="02" title="Dial · Sunray">
        <div className="flex items-center gap-3">
          {DIALS.map((d) => (
            <Chip key={d.id} selected={s.dialId === d.id} onClick={() => s.setDial(d.id)} label={`${d.label}${d.price ? ` (+${fmtEUR(d.price)})` : ""}`}>
              <span
                className="block h-full w-full rounded-full"
                style={{ background: `conic-gradient(from 210deg at 50% 50%, ${d.deep}, ${d.base} 30%, ${d.deep} 55%, ${d.base} 80%, ${d.deep})` }}
              />
            </Chip>
          ))}
        </div>
        <div className="mt-3.5 flex items-baseline justify-between">
          <p className="text-sm font-medium text-ink">{dial.label}</p>
          <span className="text-[11px] tabular-nums text-brass">{dial.price ? `+${fmtEUR(dial.price)}` : "included"}</span>
        </div>
      </Section>

      {/* STRAP */}
      <Section n="03" title="Strap · Fitting">
        <div className="grid grid-cols-3 gap-1.5">
          {STRAP_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => s.setStrapType(t.id)}
              className={`border px-1 py-2.5 text-center transition-all duration-200 ${
                s.strapTypeId === t.id
                  ? "border-brass bg-brass/10 text-ink"
                  : "border-line bg-panel2 text-ink2 hover:border-line2 hover:text-ink"
              }`}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em]">{t.label.split(" ")[0]}</span>
              <span className="mt-0.5 block text-[9px] tracking-wide text-muted">{t.label.split(" ")[1] ?? ""}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">{stype.desc}</p>

        {s.strapTypeId === "bracelet" ? (
          <p className="mt-3 border border-dashed border-line px-3 py-2 text-[11px] text-ink2">
            Milanese mesh is woven in <span className="text-brass">{finish.label.toLowerCase()}</span> — change the case metal above.
          </p>
        ) : (
          <div className="mt-3.5 flex items-center gap-3">
            {palette.map((c) => (
              <Chip key={c.id} selected={s.strapColorId === c.id} onClick={() => s.setStrapColor(c.id)} label={c.label}>
                <span
                  className="block h-full w-full rounded-full"
                  style={{ background: `radial-gradient(circle at 32% 30%, ${c.color} 0%, ${c.color} 55%, #000 160%)`, filter: "brightness(1.35)" }}
                />
              </Chip>
            ))}
            <span className="ml-1 text-[11px] text-ink2">{scol.label}</span>
          </div>
        )}
        <div className="mt-3 flex items-baseline justify-between">
          <p className="text-sm font-medium text-ink">{stype.label}</p>
          <span className="text-[11px] tabular-nums text-brass">{stype.price ? `+${fmtEUR(stype.price)}` : "included"}</span>
        </div>
      </Section>

      {/* COMPLICATIONS */}
      <Section n="04" title="Complications">
        <ul className="space-y-3.5">
          {COMPLICATIONS.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">{c.label}</p>
                <p className="text-[11px] text-muted">{c.sub}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] tabular-nums text-brass">{c.price ? `+${fmtEUR(c.price)}` : "incl."}</span>
                <Toggle on={s.comps[c.id]} onChange={() => s.toggleComp(c.id)} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[10px] leading-relaxed tracking-wide text-muted">
          Hover a complication on the dial to identify it — each one is driven by your actual local time.
        </p>
      </Section>

      <div className="px-5 py-4 text-[10px] uppercase tracking-[0.25em] text-muted">
        Assembled by hand · Biel/Bienne
      </div>
    </div>
  );
}

/* ---------------- spec sheet (right rail) ---------------- */

export function SpecPanel() {
  const s = useAtelier();
  const cfg = cfgOf(s);
  const price = totalPrice(cfg);
  const shown = useAnimatedNumber(price);
  const ref = referenceOf(cfg);
  const [reserved, setReserved] = useState(false);

  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const utcOffset = useMemo(() => {
    const m = -new Date().getTimezoneOffset();
    const sign = m >= 0 ? "+" : "−";
    return `UTC${sign}${Math.floor(Math.abs(m) / 60)}:${String(Math.abs(m) % 60).padStart(2, "0")}`;
  }, []);

  const specs: [string, string][] = [
    ["Calibre", "MR·03 manufacture, automatic"],
    ["Frequency", "4 Hz · 28,800 vph sweep"],
    ["Power reserve", "72 hours"],
    ["Case", `40.5 × 11.3 mm · ${caseById(cfg.caseId).label}`],
    ["Dial", dialById(cfg.dialId).label],
    ["Strap", `${strapTypeById(cfg.strapTypeId).label} · ${strapColorOf(cfg).label}`],
    ["Crystal", "Domed sapphire, inner AR"],
    ["Water resistance", "10 ATM"],
    ["Your timezone", `${tz} (${utcOffset})`],
  ];

  const download = () => {
    const blob = new Blob([specSheetText(cfg)], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${ref.replace(/[\s/·]+/g, "-")}.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  return (
    <div className="mr-scroll flex h-full flex-col overflow-y-auto">
      <div className="border-b border-line px-5 py-5">
        <p className="text-[10px] uppercase tracking-[0.28em] text-muted">Reference</p>
        <p className="mt-1.5 font-display text-[21px] leading-tight tracking-wide text-brasshi">{ref}</p>
        <p className="mt-1 text-[11px] text-muted">Unique to this configuration</p>
      </div>

      <dl className="border-b border-line px-5 py-4">
        {specs.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line/50 py-2 last:border-0">
            <dt className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-muted">{k}</dt>
            <dd className="text-right text-[12px] text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="border-b border-line px-5 py-5">
        <p className="text-[10px] uppercase tracking-[0.28em] text-muted">Atelier price</p>
        <p className="mt-1 font-display text-[34px] leading-none text-ink tabular-nums">{fmtEUR(shown)}</p>
        <p className="mt-1.5 text-[11px] text-muted">Base {fmtEUR(BASE_PRICE)} · incl. fitting & 5-year guarantee</p>
      </div>

      <div className="mt-auto space-y-2 px-5 py-5">
        <button
          onClick={() => {
            setReserved(true);
            window.setTimeout(() => setReserved(false), 2600);
          }}
          className={`w-full py-3 text-[11px] font-semibold uppercase tracking-[0.22em] transition-all duration-200 active:translate-y-px ${
            reserved ? "bg-patina text-bg" : "bg-brass text-bg hover:bg-brasshi"
          }`}
        >
          {reserved ? "Reserved for you ✓" : "Reserve at the atelier"}
        </button>
        <button
          onClick={download}
          className="w-full border border-line2 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink2 transition hover:border-brass hover:text-brass"
        >
          Download spec sheet
        </button>
      </div>
    </div>
  );
}

/* ---------------- hint bar ---------------- */

export function HintBar({ onAr }: { onAr: () => void }) {
  return (
    <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap">
      {[
        ["Drag", "orbit"],
        ["Scroll", "zoom"],
        ["Hover dial", "complications"],
      ].map(([k, v]) => (
        <span key={k} className="border border-line bg-panel/85 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.18em] text-muted backdrop-blur-sm">
          <span className="text-brass">{k}</span> — {v}
        </span>
      ))}
      <button
        onClick={onAr}
        className="pointer-events-auto flex items-center gap-2 border border-brass/60 bg-brass/15 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-brasshi backdrop-blur-sm transition hover:bg-brass/30"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
        Try on your wrist
      </button>
    </div>
  );
}
