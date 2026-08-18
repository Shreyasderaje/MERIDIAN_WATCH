import * as THREE from "three";

function canvas(size: number, w?: number) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = w ?? size;
  return { c, ctx: c.getContext("2d")! };
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function trackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  spacing: number
) {
  let x = cx - ((text.length - 1) * spacing) / 2;
  for (const ch of text) {
    ctx.fillText(ch, x, cy);
    x += spacing;
  }
}

/** Main dial — sunray brushing, minute track, brand printing. */
export function makeDialTexture(base: string, deep: string, ink: string): THREE.Texture {
  const S = 1024;
  const { c, ctx } = canvas(S);
  const tex = toTexture(c);

  const draw = () => {
    ctx.clearRect(0, 0, S, S);
    drawDial(ctx, S, base, deep, ink);
    tex.needsUpdate = true;
  };
  draw();
  // re-print once the display face has arrived
  if (typeof document !== "undefined" && document.fonts?.ready) {
    document.fonts.ready.then(() => draw()).catch(() => undefined);
  }
  return tex;
}

function drawDial(ctx: CanvasRenderingContext2D, S: number, base: string, deep: string, ink: string) {
  const cx = S / 2;

  // base radial tone
  const g = ctx.createRadialGradient(cx, cx * 0.9, 10, cx, cx, cx);
  g.addColorStop(0, base);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // sunray brushing — hundreds of faint alternating wedges from the centre
  ctx.save();
  ctx.translate(cx, cx);
  for (let i = 0; i < 720; i++) {
    const a = (i / 720) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, cx * 1.02, a, a + Math.PI / 360);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.028)" : "rgba(0,0,0,0.035)";
    ctx.fill();
  }
  ctx.restore();

  // fumé vignette
  const v = ctx.createRadialGradient(cx, cx, S * 0.28, cx, cx, S * 0.5);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, S, S);

  // minute track
  ctx.save();
  ctx.translate(cx, cx);
  ctx.strokeStyle = ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const hour = i % 5 === 0;
    const r1 = S * (hour ? 0.437 : 0.455);
    const r2 = S * 0.478;
    ctx.lineWidth = hour ? 5 : 2;
    ctx.globalAlpha = hour ? 0.9 : 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.lineTo(Math.sin(a) * r2, -Math.cos(a) * r2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // brand block
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.95;
  ctx.font = `500 ${S * 0.047}px Fraunces, Georgia, serif`;
  trackedText(ctx, "MERIDIAN", cx, S * 0.315, S * 0.052);
  ctx.globalAlpha = 0.66;
  ctx.font = `400 ${S * 0.024}px Archivo, sans-serif`;
  trackedText(ctx, "AUTOMATIQUE", cx, S * 0.372, S * 0.03);
  ctx.font = `400 ${S * 0.02}px Archivo, sans-serif`;
  ctx.globalAlpha = 0.55;
  trackedText(ctx, "SWISS MADE", cx, S * 0.905, S * 0.023);
  ctx.globalAlpha = 1;
}

/** Recessed small-seconds subdial. */
export function makeSubdialTexture(base: string, ink: string): THREE.Texture {
  const S = 512;
  const { c, ctx } = canvas(S);
  const cx = S / 2;

  const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
  g.addColorStop(0, base);
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);

  // concentric azurage grooves
  for (let r = 8; r < cx; r += 7) {
    ctx.beginPath();
    ctx.arc(cx, cx, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 14 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.translate(cx, cx);
  ctx.strokeStyle = ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const r1 = S * (major ? 0.36 : 0.4);
    const r2 = S * 0.44;
    ctx.lineWidth = major ? 6 : 2.5;
    ctx.globalAlpha = major ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.lineTo(Math.sin(a) * r2, -Math.cos(a) * r2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  return toTexture(c);
}

/** Date aperture — today's date printed on ivory. */
export function makeDateTexture(): THREE.Texture {
  const { c, ctx } = canvas(256, 160);
  ctx.fillStyle = "#f2eee2";
  ctx.fillRect(0, 0, 256, 160);
  const day = new Date().getDate();
  ctx.fillStyle = "#17161a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 92px Archivo, sans-serif";
  ctx.fillText(String(day), 128, 86);
  ctx.fillStyle = "#a4432a";
  ctx.font = "600 22px Archivo, sans-serif";
  const wd = new Date().toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
  ctx.fillText(wd, 128, 26);
  return toTexture(c);
}
