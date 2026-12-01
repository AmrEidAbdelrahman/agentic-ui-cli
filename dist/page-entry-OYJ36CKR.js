// packages/screenshot/src/page.ts
import { domToCanvas } from "modern-screenshot";

// packages/screenshot/src/annotate.ts
var MAX_WIDTH = 1600;
var QUALITY = 0.8;
function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(bin);
}
var ACCENT = "#6457f9";
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function wrap(ctx, text, maxWidth, maxLines) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
      continue;
    }
    lines.push(line);
    line = word;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) lines.push(line);
  const cut = lines.join(" ").length < text.replace(/\s+/g, " ").trim().length;
  if (cut) {
    let last = lines[lines.length - 1] ?? "";
    while (last && ctx.measureText(`${last}\u2026`).width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.trimEnd()}\u2026`;
  }
  return lines;
}
function highlight(ctx, r, img, k, label, color = ACCENT, parts) {
  const tint = /^#[0-9a-f]{6}$/i.test(color) ? color : ACCENT;
  const u = Math.max(1, k);
  const pad = 4 * u;
  const grow = (b) => ({ x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2 });
  const box = grow(r);
  const holes = (parts == null ? void 0 : parts.length) ? parts.map((p) => ({ ...grow(p), n: p.n })) : [{ ...box, n: 0 }];
  const radius = 6 * u;
  const dim = new OffscreenCanvas(img.w, img.h);
  const dctx = dim.getContext("2d");
  dctx.fillStyle = "rgba(10, 10, 20, 0.45)";
  dctx.fillRect(0, 0, img.w, img.h);
  dctx.globalCompositeOperation = "destination-out";
  dctx.fillStyle = "#000";
  for (const b of holes) {
    dctx.beginPath();
    dctx.roundRect(b.x, b.y, b.width, b.height, radius);
    dctx.fill();
  }
  ctx.drawImage(dim, 0, 0);
  for (const b of holes) {
    roundRect(ctx, b.x, b.y, b.width, b.height, radius);
    ctx.lineWidth = 7 * u;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }
  for (const b of holes) {
    roundRect(ctx, b.x, b.y, b.width, b.height, radius);
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = tint;
    ctx.stroke();
  }
  if (parts == null ? void 0 : parts.length) {
    const d = 18 * u;
    ctx.font = `700 ${11 * u}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const b of holes) {
      const cx = Math.min(Math.max(d / 2 + 2 * u, b.x), img.w - d / 2 - 2 * u);
      const cy = Math.min(Math.max(d / 2 + 2 * u, b.y), img.h - d / 2 - 2 * u);
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.lineWidth = 2 * u;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(b.n), cx, cy + 0.5 * u);
    }
    ctx.textAlign = "start";
  }
  if (!(label == null ? void 0 : label.trim())) return;
  const font = 14 * u;
  ctx.font = `600 ${font}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const maxText = Math.min(360 * u, img.w - 24 * u);
  const lines = wrap(ctx, label, maxText, 3);
  const lineH = font * 1.35;
  const padX = 10 * u, padY = 8 * u;
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2;
  const bh = lines.length * lineH + padY * 2;
  const gap = 10 * u;
  const clampX = (x) => Math.min(Math.max(4 * u, x), img.w - bw - 4 * u);
  const fits = (y) => y >= 4 * u && y + bh <= img.h - 4 * u;
  const clear = (x, y) => holes.every((b) => x + bw < b.x - 2 * u || x > b.x + b.width + 2 * u || y + bh < b.y - 2 * u || y > b.y + b.height + 2 * u);
  const spots = [];
  for (const at2 of [box, ...(parts == null ? void 0 : parts.length) ? holes : []]) {
    spots.push({ x: clampX(at2.x), y: at2.y + at2.height + gap, below: true, at: at2 }, { x: clampX(at2.x), y: at2.y - gap - bh, below: false, at: at2 });
  }
  const best = spots.find((s) => fits(s.y) && clear(s.x, s.y));
  const fallbackBelow = box.y + box.height + gap + bh <= img.h;
  const { x: bx, y: by, below, at } = best ?? {
    x: clampX(box.x),
    y: fallbackBelow ? box.y + box.height + gap : Math.max(4 * u, box.y - gap - bh),
    below: fallbackBelow,
    at: box
  };
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 12 * u;
  ctx.shadowOffsetY = 3 * u;
  roundRect(ctx, bx, by, bw, bh, 8 * u);
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, bx, by, bw, bh, 8 * u);
  ctx.lineWidth = 2 * u;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  const px = Math.min(Math.max(bx + 14 * u, at.x + 14 * u), bx + bw - 14 * u);
  ctx.beginPath();
  if (below) {
    ctx.moveTo(px - 7 * u, by + 1);
    ctx.lineTo(px, by - 7 * u);
    ctx.lineTo(px + 7 * u, by + 1);
  } else {
    ctx.moveTo(px - 7 * u, by + bh - 1);
    ctx.lineTo(px, by + bh + 7 * u);
    ctx.lineTo(px + 7 * u, by + bh - 1);
  }
  ctx.closePath();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, bx + padX, by + padY + i * lineH + (lineH - font) / 2));
}
async function processImage(bitmap, req) {
  var _a;
  const ratio = bitmap.width / Math.max(1, req.viewport.width);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const w = Math.round(bitmap.width * scale), hgt = Math.round(bitmap.height * scale);
  const canvas = new OffscreenCanvas(w, hgt);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, hgt);
  bitmap.close();
  const k = ratio * scale;
  const toImage = (r) => ({ x: Math.round(r.x * k), y: Math.round(r.y * k), width: Math.round(r.width * k), height: Math.round(r.height * k) });
  ctx.fillStyle = "#9ca3af";
  for (const m of req.masks) {
    const r = toImage(m);
    ctx.fillRect(r.x, r.y, r.width, r.height);
  }
  let rect = { x: 0, y: 0, width: w, height: hgt };
  if (req.outline) {
    rect = toImage(req.outline);
    highlight(ctx, rect, { w, h: hgt }, k, req.label, req.color, (_a = req.outlines) == null ? void 0 : _a.map((o) => ({ ...toImage(o), n: o.n })));
  }
  const out = await canvas.convertToBlob({ type: "image/webp", quality: QUALITY });
  const type = out.type || "image/webp";
  return { dataUrl: `data:${type};base64,${bytesToBase64(new Uint8Array(await out.arrayBuffer()))}`, rect };
}

// packages/screenshot/src/request.ts
var nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
var FORM_FIELDS = 'input:not([type=button]):not([type=submit]):not([type=reset]):not([type=hidden]):not([type=image]), textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';
function maskRects(doc = document, extra = "") {
  const out = [];
  let selector = FORM_FIELDS;
  if (extra) {
    try {
      doc.createDocumentFragment().querySelector(extra);
      selector = `${FORM_FIELDS}, ${extra}`;
    } catch {
    }
  }
  for (const el of doc.querySelectorAll(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
    out.push({ x: r.x, y: r.y, width: r.width, height: r.height });
    if (out.length >= 500) break;
  }
  return out;
}
var union = (rs) => {
  if (!rs.length) return null;
  const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
  return { x, y, width: Math.max(...rs.map((r) => r.x + r.width)) - x, height: Math.max(...rs.map((r) => r.y + r.height)) - y };
};
async function captureRequest(a, ctx, opts = {}) {
  var _a;
  const el = ((_a = ctx.anchor) == null ? void 0 : _a.isConnected) ? ctx.anchor : null;
  const measure = () => {
    var _a2, _b;
    const many = ((_a2 = ctx.regions) == null ? void 0 : _a2.call(ctx)) ?? [];
    if (many.length > 1) return many;
    const one = ((_b = ctx.region) == null ? void 0 : _b.call(ctx)) ?? (el == null ? void 0 : el.getBoundingClientRect()) ?? (a.target.kind === "area" ? a.target.rect : null);
    return one ? [one] : [];
  };
  const offScreen = (r2) => r2.y < 0 || r2.y + r2.height > innerHeight || r2.x < 0 || r2.x + r2.width > innerWidth;
  let rects = measure();
  let all = union(rects);
  if (el && all && offScreen(all)) {
    if (rects.length > 1 && all.height < innerHeight && all.width <= innerWidth) {
      scrollBy({ left: all.x < 0 || all.x + all.width > innerWidth ? all.x + all.width / 2 - innerWidth / 2 : 0, top: all.y + all.height / 2 - innerHeight / 2, behavior: "instant" });
      await nextFrame();
      rects = measure();
      all = union(rects);
    }
    if (all && offScreen(all) && (rects.length > 1 || all.height < innerHeight)) {
      el.scrollIntoView({ block: rects.length > 1 ? "start" : "center", inline: "nearest" });
      await nextFrame();
      await nextFrame();
      rects = measure();
      all = union(rects);
    }
  }
  const outlines = rects.length > 1 ? rects.map((r2, i) => ({ x: r2.x, y: r2.y, width: r2.width, height: r2.height, n: r2.n ?? i + 1 })).filter((r2) => r2.x + r2.width > 0 && r2.y + r2.height > 0 && r2.x < innerWidth && r2.y < innerHeight) : void 0;
  const r = outlines ? union(outlines) : all;
  return {
    outline: r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null,
    ...(outlines == null ? void 0 : outlines.length) ? { outlines } : {},
    masks: maskRects(document, opts.mask),
    viewport: { width: innerWidth, height: innerHeight },
    label: a.comment,
    ...ctx.color ? { color: ctx.color } : {}
  };
}

// packages/screenshot/src/page.ts
var SKIP = "agentic-ui-toolbar, [data-agentic-ui-ignore]";
async function drawViewport(opts = {}) {
  const scale = opts.scale ?? Math.min(2, window.devicePixelRatio || 1);
  const bg = getComputedStyle(document.body).backgroundColor;
  return domToCanvas(document.documentElement, {
    width: innerWidth,
    height: innerHeight,
    scale,
    // Transparent pages are white in the browser.
    backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" ? bg : "#ffffff",
    // A margin, not a transform: a transform would carry fixed elements off screen with it.
    style: { marginTop: `${-scrollY}px`, marginLeft: `${-scrollX}px` },
    filter: (node) => !(node instanceof Element && node.matches(SKIP)),
    timeout: opts.timeoutMs ?? 5e3
  });
}
async function screenshotFromPage(req) {
  const canvas = await drawViewport();
  const bitmap = await createImageBitmap(canvas);
  const { dataUrl, rect } = await processImage(bitmap, req);
  return { dataUrl, rect };
}
async function noteScreenshot(a, ctx, opts = {}) {
  var _a;
  const req = await captureRequest(a, ctx, opts);
  const restore = await ((_a = ctx.hideUi) == null ? void 0 : _a.call(ctx)) ?? (() => {
  });
  try {
    return await screenshotFromPage(req);
  } finally {
    restore();
  }
}
export {
  drawViewport,
  noteScreenshot,
  screenshotFromPage
};
