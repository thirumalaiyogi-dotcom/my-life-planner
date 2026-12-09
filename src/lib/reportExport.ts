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
