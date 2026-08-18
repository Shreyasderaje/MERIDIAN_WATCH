import { create } from "zustand";
import { DEFAULT_CONFIG, LEATHER_COLORS, RUBBER_COLORS, type ConfigState, type Complication } from "./watchData";

interface AtelierStore extends ConfigState {
  mode: "studio" | "ar";
  pulseKey: number; // bumped on every visual change → watch "pop" feedback

  setCase: (id: string) => void;
  setDial: (id: string) => void;
  setStrapType: (id: string) => void;
  setStrapColor: (id: string) => void;
  toggleComp: (id: Complication["id"]) => void;
  setMode: (m: "studio" | "ar") => void;
}

const pulse = (s: AtelierStore) => ({ pulseKey: s.pulseKey + 1 });

export const useAtelier = create<AtelierStore>((set) => ({
  ...DEFAULT_CONFIG,
  mode: "studio",
  pulseKey: 0,

  setCase: (id) => set((s) => ({ caseId: id, ...pulse(s) })),
  setDial: (id) => set((s) => ({ dialId: id, ...pulse(s) })),

  setStrapType: (id) =>
    set((s) => {
      // reset strap colour into the palette of the new material
      const list = id === "rubber" ? RUBBER_COLORS : LEATHER_COLORS;
      const has = list.some((c) => c.id === s.strapColorId);
      return { strapTypeId: id, strapColorId: has ? s.strapColorId : list[0].id, ...pulse(s) };
    }),

  setStrapColor: (id) => set((s) => ({ strapColorId: id, ...pulse(s) })),

  toggleComp: (id) =>
    set((s) => ({ comps: { ...s.comps, [id]: !s.comps[id] }, ...pulse(s) })),

  setMode: (m) => set({ mode: m }),
}));
