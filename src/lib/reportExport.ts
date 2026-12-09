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
const C = { bg: "#F5F5F7", card: "#FFFFFF", ink: "#1D1D1F", muted: "#6E6E73", line: "#E8E8ED", soft: "#EDEDF0", brand: "#4F46E5", brandSoft: "#E9E8FD", check: "#C7C7CC" };
const W = 1080, PAD = 56, CARD_PAD = 40, GAP = 28;
const INNER = W - PAD * 2 - CARD_PAD * 2;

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
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, ctx.canvas.height);
    ctx.fillStyle = C.brand; ctx.fillRect(0, 0, W, headH);
  }
  font(26, 600); text(doc.app.toUpperCase(), PAD, 78, "rgba(255,255,255,0.75)");
  font(56, 800); text(fit(ctx, doc.title, W - PAD * 2), PAD, 150, "#FFFFFF");
  font(32, 500); text(fit(ctx, doc.period, W - PAD * 2), PAD, 204, "rgba(255,255,255,0.9)");

  let y = headH + 40;
  const card = (h: number) => { if (draw) rr(ctx, PAD, y, W - PAD * 2, h, 32, C.card); };
  const x0 = PAD + CARD_PAD;
  const title = (s: string, top: number, right?: string) => {
    font(34, 700); text(fit(ctx, s, INNER - (right ? 260 : 0)), x0, top + 34, C.ink);
    if (right) { font(30, 700); text(right, x0 + INNER, top + 34, C.ink, "right"); }
  };

  for (const s of doc.sections) {
    if (s.type === "tiles") {
      const cols = 2, tileGap = 20, tw = (W - PAD * 2 - tileGap) / cols, th = 168;
      const rows = Math.ceil(s.items.length / cols);
      s.items.forEach((it, i) => {
        const tx = PAD + (i % cols) * (tw + tileGap), ty = y + Math.floor(i / cols) * (th + tileGap);
        if (draw) rr(ctx, tx, ty, tw, th, 28, C.card);
        font(52, 800); text(fit(ctx, it.value, tw - 64), tx + 32, ty + 80, it.color ?? C.ink);
        font(26, 500); text(fit(ctx, it.label, tw - 64), tx + 32, ty + 130, C.muted);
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
        if (draw && hp > 0) rr(ctx, bx, base - hd - hp, bw, hp, Math.min(10, bw / 2), C.check);
        if (draw && hd > 0) rr(ctx, bx, base - hd, bw, hd, Math.min(10, bw / 2), C.brand);
        if (i % s.showEvery === 0) { font(22, 500); text(b.label, bx + bw / 2, base + 34, C.muted, "center"); }
      });
      const ly = base + 76;
      if (draw) { rr(ctx, x0, ly - 18, 20, 20, 6, C.brand); }
      font(24, 500); text(s.legend[0], x0 + 30, ly, C.muted);
      const lw = ctx.measureText(s.legend[0]).width;
      if (draw) { rr(ctx, x0 + 60 + lw, ly - 18, 20, 20, 6, C.check); }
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
        if (draw) { rr(ctx, x0, ry + 56, INNER, 12, 6, C.soft); if (r.pct > 0) rr(ctx, x0, ry + 56, Math.max(12, (INNER * Math.min(100, r.pct)) / 100), 12, 6, r.color); }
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
        if (draw) rr(ctx, gx, gy, gw, gh, 22, C.bg);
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

  font(22, 500); text(doc.footer, W / 2, y + 30, C.muted, "center");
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
const STICKER_COLORS = ["#FFFFFF", "#D9F99D", "#FDE68A", "#FBCFE8"];

export async function renderStory(s: StoryDoc) {
  if (document.fonts?.ready) await document.fonts.ready;
  const ff = fontFamily();
  const canvas = document.createElement("canvas");
  canvas.width = SW; canvas.height = SH;
  const ctx = canvas.getContext("2d")!;
  const font = (size: number, weight = 800) => { ctx.font = `${weight} ${size}px ${ff}`; };

  // Background: bold gradient + soft glowing blobs.
  const g = ctx.createLinearGradient(0, 0, SW, SH);
  g.addColorStop(0, "#4F46E5"); g.addColorStop(0.55, "#9333EA"); g.addColorStop(1, "#EC4899");
  ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  const blob = (x: number, y: number, r: number, c: string) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, SW, SH);
  };
  blob(920, 260, 520, "rgba(217,249,157,0.55)");
  blob(80, 1500, 620, "rgba(251,146,60,0.45)");
  blob(980, 1700, 420, "rgba(56,189,248,0.35)");
  // Sparkles
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const star = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  };
  star(150, 560, 26); star(950, 640, 18); star(880, 1180, 30); star(200, 1080, 14);

  // Top row: app tag pill + date sticker
  font(30, 700);
  const tagW = ctx.measureText(s.tag).width + 56;
  rr(ctx, 64, 90, tagW, 70, 35, "rgba(255,255,255,0.18)");
  ctx.fillStyle = "#FFFFFF"; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.fillText(s.tag, 92, 126);
  ctx.save(); ctx.translate(SW - 150, 140); ctx.rotate(0.12);
  rr(ctx, -92, -62, 184, 124, 28, "#D9F99D");
  font(46, 900); ctx.fillStyle = "#1D1D1F"; ctx.textAlign = "center"; ctx.fillText(s.date, 0, 4);
  ctx.restore();

  // Kicker + headline
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  font(34, 800); ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillText(s.kicker, 64, 280);
  font(92, 900);
  const lines = wrap(ctx, s.headline, SW - 128).slice(0, 3);
  ctx.fillStyle = "#FFFFFF";
  lines.forEach((l, i) => ctx.fillText(l, 64, 384 + i * 104));
  let y = 384 + (lines.length - 1) * 104;

  // Score ring
  const cx = SW / 2, cy = y + 330, R = 210;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 44;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#D9F99D";
  ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0.001, Math.min(100, s.score))) / 100); ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#FFFFFF";
  font(150, 900); ctx.textBaseline = "middle"; ctx.fillText(`${Math.round(s.score)}%`, cx, cy - 10);
  font(32, 700); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText(s.scoreLabel, cx, cy + 92);
  y = cy + R + 90;

  // Stickers: 2 columns, slightly tilted like real stickers.
  const cols = 2, gap = 36, w = (SW - 128 - gap) / cols, h = 200;
  s.stickers.slice(0, 4).forEach((st, i) => {
    const x = 64 + (i % cols) * (w + gap), sy = y + Math.floor(i / cols) * (h + gap);
    ctx.save();
    ctx.translate(x + w / 2, sy + h / 2); ctx.rotate(i % 2 ? 0.035 : -0.035);
    ctx.shadowColor = "rgba(0,0,0,0.18)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    rr(ctx, -w / 2, -h / 2, w, h, 40, STICKER_COLORS[i % STICKER_COLORS.length]);
    ctx.shadowColor = "transparent";
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#1D1D1F";
    font(56, 400); ctx.fillText(st.emoji, -w / 2 + 34, -h / 2 + 82);
    font(64, 900); ctx.fillText(fit(ctx, st.value, w - 150), -w / 2 + 112, -h / 2 + 86);
    font(30, 700); ctx.fillStyle = "#3A3A40"; ctx.fillText(fit(ctx, st.label, w - 68), -w / 2 + 34, -h / 2 + 152);
    ctx.restore();
  });

  // Footer pill + hashtag
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  font(30, 800);
  const fw = ctx.measureText(s.footer).width + 72;
  rr(ctx, (SW - fw) / 2, SH - 210, fw, 76, 38, "#1D1D1F");
  ctx.fillStyle = "#D9F99D"; ctx.fillText(s.footer, SW / 2, SH - 171);
  font(30, 700); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText(s.hashtag, SW / 2, SH - 90);
  return canvas;
}
