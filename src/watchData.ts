/* ------------------------------------------------------------------ */
/*  MERIDIAN atelier — configuration catalogue, pricing & references  */
/* ------------------------------------------------------------------ */

export interface CaseFinish {
  id: string;
  label: string;
  code: string;
  color: string;      // PBR base color
  swatch: [string, string]; // css highlight + base for the UI chip
  metalness: number;
  roughness: number;
  price: number;
  note: string;
}

export const CASE_FINISHES: CaseFinish[] = [
  { id: "steel",    label: "904L Steel",        code: "ST", color: "#d6d8db", swatch: ["#ffffff", "#b9bdc4"], metalness: 1.0, roughness: 0.17, price: 0,    note: "Mirror-polished, vertical-brushed flanks" },
  { id: "titanium", label: "Grade-5 Titanium",  code: "TI", color: "#a7abb0", swatch: ["#e0e2e4", "#8d9298"], metalness: 1.0, roughness: 0.34, price: 900,  note: "Bead-blasted, 40% lighter than steel" },
  { id: "gold",     label: "18k Yellow Gold",   code: "GD", color: "#d0a03e", swatch: ["#ffe6a3", "#c39430"], metalness: 1.0, roughness: 0.14, price: 4200, note: "4N alloy, hand-polished bezel" },
  { id: "rose",     label: "5N Rose Gold",      code: "RG", color: "#c98a5e", swatch: ["#ffd9bd", "#b57548"], metalness: 1.0, roughness: 0.16, price: 4600, note: "Warm 5N cast, satin crown" },
  { id: "dlc",      label: "Black DLC Steel",   code: "BK", color: "#26262b", swatch: ["#5a5a64", "#1d1d22"], metalness: 0.9, roughness: 0.26, price: 1400, note: "Diamond-like carbon, gunmetal lustre" },
];

export interface DialOption {
  id: string;
  label: string;
  code: string;
  base: string;       // main colour
  deep: string;       // vignette shade
  accent: string;     // second-hand / glow accent
  text: string;       // printed colour on the dial
  price: number;
  glow: string;       // ambient page glow tint
}

export const DIALS: DialOption[] = [
  { id: "onyx",    label: "Onyx Sunray",    code: "ON", base: "#191a1e", deep: "#0a0a0d", accent: "#c9a45c", text: "#d9d2c2", price: 0,   glow: "#c9a45c" },
  { id: "ivory",   label: "Ivory Lacquer",  code: "IV", base: "#e6decc", deep: "#c9bfa6", accent: "#a4432a", text: "#2a2620", price: 0,   glow: "#e0d4b4" },
  { id: "atlantic",label: "Atlantic",       code: "AT", base: "#1c2f4d", deep: "#0b1526", accent: "#e8cd8f", text: "#d8dde6", price: 250, glow: "#3d6a9e" },
  { id: "verde",   label: "Racing Verde",   code: "VE", base: "#1e3d31", deep: "#0b1a14", accent: "#ecd39a", text: "#d6e2da", price: 250, glow: "#3f7a63" },
  { id: "salmon",  label: "Salmon Fumé",    code: "SA", base: "#d5906f", deep: "#a05a41", accent: "#33221c", text: "#3c231a", price: 350, glow: "#d5906f" },
];

export interface StrapColor { id: string; label: string; color: string; rough: number }

export const LEATHER_COLORS: StrapColor[] = [
  { id: "noir",     label: "Noir",     color: "#211d1b", rough: 0.55 },
  { id: "cognac",   label: "Cognac",   color: "#7a4a28", rough: 0.5  },
  { id: "navy",     label: "Navy",     color: "#233148", rough: 0.55 },
  { id: "forest",   label: "Forest",   color: "#26402f", rough: 0.55 },
  { id: "bordeaux", label: "Bordeaux", color: "#4b2230", rough: 0.5  },
];

export const RUBBER_COLORS: StrapColor[] = [
  { id: "vblack", label: "Vulcan Black", color: "#1c1c1f", rough: 0.42 },
  { id: "slate",  label: "Slate",        color: "#3d444c", rough: 0.42 },
  { id: "sand",   label: "Sand",         color: "#b3a489", rough: 0.48 },
  { id: "brick",  label: "Brick",        color: "#8a4a39", rough: 0.42 },
];

export interface StrapType {
  id: "leather" | "rubber" | "bracelet";
  label: string;
  code: string;
  price: number;
  desc: string;
}

export const STRAP_TYPES: StrapType[] = [
  { id: "leather",  label: "Calf Leather",     code: "LE", price: 0,    desc: "Hand-stitched, tone-on-tone" },
  { id: "rubber",   label: "Vulcanised Rubber",code: "RU", price: 0,    desc: "Matte FKM, signed pin buckle" },
  { id: "bracelet", label: "Milanese Mesh",    code: "BR", price: 1800, desc: "Woven mesh in the case metal" },
];

export interface Complication {
  id: "date" | "smallseconds" | "gmt";
  label: string;
  sub: string;
  tip: string;
  suffix: string;
  price: number;
}

export const COMPLICATIONS: Complication[] = [
  { id: "date",         label: "Date aperture",    sub: "3 o'clock · quickset",        tip: "Date — quickset via crown position 1", suffix: "DT",  price: 0 },
  { id: "smallseconds", label: "Small seconds",    sub: "6 o'clock subdial",           tip: "Small seconds — direct from the escapement", suffix: "SS", price: 1200 },
  { id: "gmt",          label: "GMT hand",         sub: "24-hour · local time",        tip: "24-hour hand — reads your local day cycle", suffix: "GMT", price: 2600 },
];

export const BASE_PRICE = 12400;

export interface ConfigState {
  caseId: string;
  dialId: string;
  strapTypeId: string;
  strapColorId: string;
  comps: Record<Complication["id"], boolean>;
}

export const DEFAULT_CONFIG: ConfigState = {
  caseId: "steel",
  dialId: "onyx",
  strapTypeId: "leather",
  strapColorId: "cognac",
  comps: { date: true, smallseconds: false, gmt: true },
};

/* ---------------- derived helpers ---------------- */

export const caseById = (id: string) => CASE_FINISHES.find((c) => c.id === id) ?? CASE_FINISHES[0];
export const dialById = (id: string) => DIALS.find((d) => d.id === id) ?? DIALS[0];
export const strapTypeById = (id: string) => STRAP_TYPES.find((s) => s.id === id) ?? STRAP_TYPES[0];

export function strapColorOf(cfg: ConfigState): StrapColor {
  const list = cfg.strapTypeId === "rubber" ? RUBBER_COLORS : LEATHER_COLORS;
  return list.find((c) => c.id === cfg.strapColorId) ?? list[0];
}

export function totalPrice(cfg: ConfigState): number {
  let p = BASE_PRICE;
  p += caseById(cfg.caseId).price;
  p += dialById(cfg.dialId).price;
  p += strapTypeById(cfg.strapTypeId).price;
  for (const c of COMPLICATIONS) if (cfg.comps[c.id]) p += c.price;
  return p;
}

export function referenceOf(cfg: ConfigState): string {
  const cs = caseById(cfg.caseId).code;
  const dl = dialById(cfg.dialId).code;
  const st = strapTypeById(cfg.strapTypeId).code;
  const suf = COMPLICATIONS.filter((c) => cfg.comps[c.id]).map((c) => c.suffix).join("·");
  return `MR-42 ${cs}${dl}-${st}${suf ? ` / ${suf}` : ""}`;
}

export function specSheetText(cfg: ConfigState): string {
  const cs = caseById(cfg.caseId);
  const dl = dialById(cfg.dialId);
  const st = strapTypeById(cfg.strapTypeId);
  const price = totalPrice(cfg);
  const comps = COMPLICATIONS.filter((c) => cfg.comps[c.id]);
  return [
    "MERIDIAN — ATELIER SPECIFICATION",
    "=================================",
    `Reference        ${referenceOf(cfg)}`,
    `Case             40.5 mm × 11.3 mm — ${cs.label}`,
    `Dial             ${dl.label}`,
    `Strap            ${st.label} (${strapColorOf(cfg).label})`,
    `Complications    ${comps.length ? comps.map((c) => c.label).join(", ") : "Time only"}`,
    "",
    `Movement         Calibre MR·03, manufacture automatic`,
    `Frequency        4 Hz (28,800 vph) — sweeping seconds`,
    `Power reserve    72 hours`,
    `Crystal          Domed sapphire, inner AR`,
    `Water resistance 10 ATM`,
    "",
    `Atelier price    €${price.toLocaleString("en-US")}`,
    `Generated        ${new Date().toLocaleString()}`,
  ].join("\n");
}

export const fmtEUR = (n: number) => "€" + Math.round(n).toLocaleString("en-US");
