/**
 * Turns a report into a picture (PNG) or a one-page PDF, right in the browser.
 * No libraries: the report is drawn with the Canvas API, and the PDF is a tiny
 * hand-written file that holds that picture as a JPEG.
 */

export type ReportSection =
  | { type: "tiles"; items: { value: string; label: string; color?: string }[] }
  | { type: "chart"; title: string; bars: { label: string; done: number; pending: number }[]; legend: [string, string]; showEvery: number }
  | { type: "rows"; title: string; right?: string; rows: { label: string; right: string; pct: number; color: string }[]; empty: string }
  | { type: "grid"; title: string; items: { value: string; label: string }[]; empty: string; note?: string }
  | { type: "text"; title: string; lines: string[] };

export type ReportDoc = { app: string; title: string; period: string; footer: string; sections: ReportSection[] };

// Always the light palette, so a saved report looks the same whatever theme the phone uses.
// Neo Brutalism: mustard page, cream cards, thick black outlines and hard shadows.
const C = { bg: "#FFC93C", card: "#FFF8E7", ink: "#111111", muted: "#4A4A4A", line: "#111111", soft: "#FFFFFF", brand: "#7CC8FF", brandSoft: "#FFE7A0", check: "#FFFFFF", dot: "#E0A800" };
const W = 1080, PAD = 56, CARD_PAD = 40, GAP = 28;
const INNER = W - PAD * 2 - CARD_PAD * 2;

/** The bold number font (Archivo Black) the app uses, read from its CSS variable. */
function numberFamily() {
  if (typeof document === "undefined") return "sans-serif";
  return getComputedStyle(document.documentElement).getPropertyValue("--font-number").trim() || fontFamily();
}

function fontFamily() {
  if (typeof document === "undefined") return "sans-serif";
  return getComputedStyle(document.body).fontFamily || "sans-serif";
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? line + " " + w : w;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
}

/** Outlined box with a hard offset shadow, the app's card look. */
function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 4, off = 8) {
  if (off) rr(ctx, x + off, y + off, w, h, r, "#111111");
  rr(ctx, x, y, w, h, r, fill);
  ctx.lineWidth = lw; ctx.strokeStyle = "#111111";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.stroke();
}

/** Mustard page with a soft dot grid. */
function dots(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.dot;
  for (let y = 24; y < h; y += 36) for (let x = 24; x < w; x += 36) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); }
}

/** Lays out (and, when `draw` is true, paints) the report. Returns the height used. */
function layout(ctx: CanvasRenderingContext2D, doc: ReportDoc, draw: boolean) {
  const ff = fontFamily();
  const font = (size: number, weight = 400) => { ctx.font = `${weight} ${size}px ${ff}`; };
  const text = (s: string, x: number, y: number, color: string, align: CanvasTextAlign = "left") => {
    if (!draw) return;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x, y);
  };

  // Header band
  const headH = 250;
  if (draw) {
    dots(ctx, W, ctx.canvas.height);
    box(ctx, PAD, 36, W - PAD * 2, headH - 50, 32, C.card);
  }
  font(26, 700); text(doc.app.toUpperCase(), PAD + CARD_PAD, 96, C.muted);
  font(56, 800); text(fit(ctx, doc.title, W - PAD * 2 - CARD_PAD * 2), PAD + CARD_PAD, 160, C.ink);
  font(32, 600); text(fit(ctx, doc.period, W - PAD * 2 - CARD_PAD * 2), PAD + CARD_PAD, 208, C.ink);

  let y = headH + 40;
  const card = (h: number) => { if (draw) box(ctx, PAD, y, W - PAD * 2, h, 32, C.card); };
  const x0 = PAD + CARD_PAD;
  const title = (s: string, top: number, right?: string) => {
    font(34, 700); text(fit(ctx, s, INNER - (right ? 260 : 0)), x0, top + 34, C.ink);
    if (right) { font(30, 700); text(right, x0 + INNER, top + 34, C.ink, "right"); }
  };

  for (const s of doc.sections) {
    if (s.type === "tiles") {
      const cols = 2, tileGap = 20, tw = (W - PAD * 2 - tileGap) / cols, th = 168;
      const rows = Math.ceil(s.items.length / cols);
      const TILE = ["#FF8A7A", "#9BE27A", "#A8DCFF", "#D9C4FF"];
      s.items.forEach((it, i) => {
        const tx = PAD + (i % cols) * (tw + tileGap), ty = y + Math.floor(i / cols) * (th + tileGap);
        if (draw) box(ctx, tx, ty, tw - 8, th - 8, 28, TILE[i % TILE.length]);
        ctx.font = `400 52px ${numberFamily()}`; text(fit(ctx, it.value, tw - 72), tx + 32, ty + 80, C.ink);
        font(26, 700); text(fit(ctx, it.label, tw - 72), tx + 32, ty + 126, C.ink);
      });
      y += rows * th + (rows - 1) * tileGap + GAP;
    } else if (s.type === "chart") {
      const chartH = 260, h = CARD_PAD * 2 + 50 + chartH + 90;
      card(h);
      const top = y + CARD_PAD;
      title(s.title, top);
      const base = top + 60 + chartH, max = Math.max(1, ...s.bars.map((b) => b.done + b.pending));
      const slot = INNER / s.bars.length, bw = Math.max(6, Math.min(56, slot * 0.6));
      if (draw) { ctx.fillStyle = C.line; ctx.fillRect(x0, base, INNER, 2); }
      s.bars.forEach((b, i) => {
        const bx = x0 + i * slot + (slot - bw) / 2;
        const hd = (b.done / max) * chartH, hp = (b.pending / max) * chartH;
        if (draw && hp > 0) box(ctx, bx, base - hd - hp, bw, hp, Math.min(10, bw / 2), C.check, 3, 0);
        if (draw && hd > 0) box(ctx, bx, base - hd, bw, hd, Math.min(10, bw / 2), C.brand, 3, 0);
        if (i % s.showEvery === 0) { font(22, 500); text(b.label, bx + bw / 2, base + 34, C.muted, "center"); }
      });
      const ly = base + 76;
      if (draw) { box(ctx, x0, ly - 18, 20, 20, 6, C.brand, 2, 0); }
      font(24, 500); text(s.legend[0], x0 + 30, ly, C.muted);
      const lw = ctx.measureText(s.legend[0]).width;
      if (draw) { box(ctx, x0 + 60 + lw, ly - 18, 20, 20, 6, C.check, 2, 0); }
      text(s.legend[1], x0 + 90 + lw, ly, C.muted);
      y += h + GAP;
    } else if (s.type === "rows") {
      const rowH = 84;
      const h = CARD_PAD * 2 + 56 + (s.rows.length ? s.rows.length * rowH - 10 : 50);
      card(h);
      const top = y + CARD_PAD;
      title(s.title, top, s.right);
      if (!s.rows.length) { font(28, 400); text(s.empty, x0, top + 96, C.muted); }
      s.rows.forEach((r, i) => {
        const ry = top + 56 + i * rowH;
        font(28, 600); const right = r.right; const rw = ctx.measureText(right).width;
        text(right, x0 + INNER, ry + 40, C.ink, "right");
        font(28, 500); text(fit(ctx, r.label, INNER - rw - 24), x0, ry + 40, C.ink);
        if (draw) { box(ctx, x0, ry + 54, INNER, 16, 8, C.soft, 3, 0); if (r.pct > 0) box(ctx, x0, ry + 54, Math.max(16, (INNER * Math.min(100, r.pct)) / 100), 16, 8, r.color, 3, 0); }
      });
      y += h + GAP;
    } else if (s.type === "grid") {
      const cols = 2, gGap = 16, gw = (INNER - gGap) / cols, gh = 118;
      const rows = Math.ceil(s.items.length / cols);
      const body = s.items.length ? rows * gh + (rows - 1) * gGap : 50;
      const h = CARD_PAD * 2 + 60 + body + (s.note ? 50 : 0);
      card(h);
      const top = y + CARD_PAD;
      title(s.title, top);
      if (!s.items.length) { font(28, 400); text(s.empty, x0, top + 96, C.muted); }
      s.items.forEach((it, i) => {
        const gx = x0 + (i % cols) * (gw + gGap), gy = top + 60 + Math.floor(i / cols) * (gh + gGap);
        if (draw) box(ctx, gx, gy, gw, gh, 22, C.soft, 3, 0);
        font(36, 800); text(fit(ctx, it.value, gw - 48), gx + 24, gy + 52, C.ink);
        font(23, 500); text(fit(ctx, it.label, gw - 48), gx + 24, gy + 90, C.muted);
      });
      if (s.note) { font(23, 400); text(fit(ctx, s.note, INNER), x0, top + 60 + body + 40, C.muted); }
      y += h + GAP;
    } else if (s.type === "text") {
      font(28, 400);
      const lines = s.lines.flatMap((l) => wrap(ctx, l, INNER));
      const h = CARD_PAD * 2 + 60 + lines.length * 42;
      card(h);
      const top = y + CARD_PAD;
      title(s.title, top);
      font(28, 400);
      lines.forEach((l, i) => text(l, x0, top + 100 + i * 42, C.ink));
      y += h + GAP;
    }
  }

  font(22, 700); text(doc.footer, W / 2, y + 30, C.ink, "center");
  return y + 70;
}

export async function renderReport(doc: ReportDoc) {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = 10;
  const measure = canvas.getContext("2d")!;
  const h = Math.ceil(layout(measure, doc, false));
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  layout(ctx, doc, true);
  return canvas;
}

export function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("png"))), "image/png"));
}

/** A one-page PDF that holds the report picture, sized to A4 width. */
export async function canvasToPdf(canvas: HTMLCanvasElement) {
  const jpeg = await new Promise<Blob>((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("jpeg"))), "image/jpeg", 0.92));
  const img = new Uint8Array(await jpeg.arrayBuffer());
  const pw = 595.28, ph = +(pw * canvas.height / canvas.width).toFixed(2);
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (x: string | Uint8Array) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, body: string) => { offsets[n] = len; push(`${n} 0 obj\n${body}\nendobj\n`); };

  push("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
  push(img);
  push("\nendstream\nendobj\n");
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => String(offsets[n]).padStart(10, "0") + " 00000 n \n").join("")}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return new Blob([out], { type: "application/pdf" });
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Opens the phone's share sheet (WhatsApp etc.) when the browser can share files. */
export async function shareBlob(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: blob.type });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title });
    return true;
  }
  return false;
}

export function canShareFiles() {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  try { return navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] }); } catch { return false; }
}

/* ---------- 9:16 "status" card (WhatsApp / Instagram story size) ---------- */

export type StoryDoc = {
  tag: string;        // e.g. "MY LIFE PLANNER · 2027"
  date: string;       // short date sticker, e.g. "DEC 09"
  kicker: string;     // e.g. "TODAY'S RECAP"
  headline: string;   // the big Gen Z line
  score: number;      // 0..100
  scoreLabel: string; // under the ring
  stickers: { emoji: string; value: string; label: string }[];
  footer: string;
  hashtag: string;
};

const SW = 1080, SH = 1920;
const STICKER_COLORS = ["#FF8A7A", "#9BE27A", "#A8DCFF", "#D9C4FF"];

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = src;
  });
}

export async function renderStory(s: StoryDoc) {
  if (document.fonts?.ready) await document.fonts.ready;
  const ff = fontFamily(), nf = numberFamily();
  const art = await loadImage(s.score >= 40 ? "/art/arun-fist.webp" : "/art/priya-coffee.webp");
  const canvas = document.createElement("canvas");
  canvas.width = SW; canvas.height = SH;
  const ctx = canvas.getContext("2d")!;
  const font = (size: number, weight = 800) => { ctx.font = `${weight} ${size}px ${ff}`; };
  const num = (size: number) => { ctx.font = `400 ${size}px ${nf}`; };

  // Mustard dotted page, a few confetti shapes, one big cream card.
  dots(ctx, SW, SH);
  const tri = (x: number, y: number, r: number, rot: number, c: string) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, r * 0.6); ctx.lineTo(-r * 0.9, r * 0.6); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#111"; ctx.stroke(); ctx.restore();
  };
  tri(90, 120, 38, -0.4, "#4CC35A"); tri(990, 110, 40, 0.5, "#B18CFF"); tri(60, 1500, 34, 0.9, "#3B9EFF"); tri(1010, 1380, 36, -0.3, "#FF6B5E");
  const CX = 70, CW = SW - 140;
  font(84, 900);
  const lines = wrap(ctx, s.headline, CW - 112).slice(0, 3);
  const n = Math.min(4, s.stickers.length);
  // Card height: header 250 + headline + ring block 470 + stickers + padding; centred above the footer.
  const CH = 250 + (lines.length - 1) * 96 + 470 + (n ? Math.ceil(n / 2) * 224 : 0) + 40;
  const CY = Math.max(170, (SH - 260 - CH) / 2 + 40);
  box(ctx, CX, CY, CW, CH, 56, "#FFF8E7", 7, 16);

  // Kicker pill + date sticker
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  font(32, 800);
  const kw = ctx.measureText(s.kicker).width + 56;
  box(ctx, CX + 56, CY + 56, kw, 70, 35, "#FFC93C", 4, 0);
  ctx.fillStyle = "#111"; ctx.fillText(s.kicker, CX + 84, CY + 92);
  ctx.save(); ctx.translate(CX + CW - 130, CY + 90); ctx.rotate(0.1);
  box(ctx, -88, -50, 176, 100, 22, "#9BE27A", 4, 6);
  num(44); ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.fillText(s.date, 0, 4);
  ctx.restore();

  // Headline
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  font(84, 900);
  ctx.fillStyle = "#111";
  lines.forEach((l, i) => ctx.fillText(l, CX + 56, CY + 250 + i * 96));
  let y = CY + 250 + (lines.length - 1) * 96;
  ctx.lineCap = "round"; ctx.lineWidth = 12; ctx.strokeStyle = "#FFC93C";
  ctx.beginPath(); ctx.moveTo(CX + 60, y + 40); ctx.quadraticCurveTo(CX + 300, y + 24, CX + 520, y + 36); ctx.stroke();

  // Score ring (left) + character (right)
  const R = 170, cx = CX + 56 + R + 20, cy = y + 90 + R + 20;
  ctx.lineCap = "butt";
  ctx.lineWidth = 62; ctx.strokeStyle = "#111"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 48; ctx.strokeStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = s.score >= 70 ? "#4CC35A" : "#FFC93C";
  ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0.001, Math.min(100, s.score))) / 100); ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#111";
  num(104); ctx.fillText(fit(ctx, `${Math.round(s.score)}%`, R * 1.6), cx, cy - 12);
  font(22, 800); ctx.fillText(fit(ctx, s.scoreLabel, R * 1.45), cx, cy + 62);
  if (art) {
    const aw = 400, ah = (art.height / art.width) * aw;
    ctx.drawImage(art, CX + CW - aw - 20, cy + R + 40 - ah, aw, ah);
  }
  y = cy + R + 80;

  // Stickers: 2 × 2 outlined tiles with hard shadows.
  const cols = 2, gap = 34, w = (CW - 112 - gap) / cols, h = 190;
  s.stickers.slice(0, 4).forEach((st, i) => {
    const x = CX + 56 + (i % cols) * (w + gap), sy = y + Math.floor(i / cols) * (h + gap);
    box(ctx, x, sy, w - 8, h - 8, 34, STICKER_COLORS[i % STICKER_COLORS.length], 5, 8);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#111";
    font(56, 400); ctx.fillText(st.emoji, x + 28, sy + 84);
    num(58); ctx.fillText(fit(ctx, st.value, w - 150), x + 108, sy + 86);
    font(30, 800); ctx.fillText(fit(ctx, st.label, w - 64), x + 28, sy + 148);
  });

  // Footer: app name pill + hashtag
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  font(34, 900);
  const fw = ctx.measureText(s.tag).width + 96;
  box(ctx, (SW - fw) / 2, SH - 220, fw, 84, 42, "#FFF8E7", 5, 8);
  ctx.fillStyle = "#111"; ctx.fillText(s.tag, SW / 2, SH - 177);
  font(30, 800); ctx.fillText(`${s.footer}  ${s.hashtag}`, SW / 2, SH - 80);
  return canvas;
}
