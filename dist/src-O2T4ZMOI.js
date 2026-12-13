import {
  detailLines,
  filedLinks,
  notesFromJson
} from "./chunk-2RTHBEFV.js";

// packages/export/src/zip.ts
var CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(data) {
  let c = 4294967295;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
}
function dosTime(d) {
  return {
    time: d.getHours() << 11 | d.getMinutes() << 5 | Math.floor(d.getSeconds() / 2),
    date: Math.max(1980, d.getFullYear()) - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()
  };
}
function zip(entries, when = /* @__PURE__ */ new Date()) {
  const enc = new TextEncoder();
  const { time, date } = dosTime(when);
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const data = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 67324752, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 2048, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    locals.push(local, data);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 33639248, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 2048, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);
    offset += local.length + data.length;
  }
  const centralSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 101010256, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return concat([...locals, ...centrals, end]);
}
function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// packages/export/src/formats.ts
function primary(a) {
  return a.target.kind === "text" ? a.target.element : a.target.elements[0];
}
function describeTarget(a) {
  var _a;
  const el = primary(a);
  if (!el) return a.target.kind === "area" ? "Area of the page" : "Page";
  const what = ((_a = el.component) == null ? void 0 : _a.name) ?? `<${el.tag}>`;
  const text = el.anchors.text ? ` "${el.anchors.text.slice(0, 60)}"` : "";
  const more = a.target.kind === "area" && a.target.elements.length > 1 ? ` and ${a.target.elements.length - 1} more` : "";
  return `${what}${text}${more}`;
}
function decodeDataUrl(dataUrl2) {
  const m = /^data:image\/(png|jpeg|webp);base64,(.*)$/.exec(dataUrl2);
  if (!m) return null;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, ext: m[1] === "jpeg" ? "jpg" : m[1] };
}
var hostOf = (origin) => origin.replace(/^https?:\/\//, "").replace(/[^a-z0-9.-]+/gi, "-");
function rows(sites, opts = {}) {
  var _a, _b, _c, _d, _e, _f, _g;
  const out = [];
  let n = 0;
  for (const s of sites) {
    for (const a of s.notes) {
      n++;
      const el = primary(a);
      const src = (_a = el == null ? void 0 : el.component) == null ? void 0 : _a.source;
      const shot = ((_b = a.screenshot) == null ? void 0 : _b.dataUrl) ? decodeDataUrl(a.screenshot.dataUrl) : null;
      out.push({
        n,
        site: s.origin,
        env: s.env ?? ((_c = a.build) == null ? void 0 : _c.env) ?? "",
        url: a.page.url,
        pageTitle: a.page.title,
        element: describeTarget(a),
        component: ((_e = (_d = el == null ? void 0 : el.component) == null ? void 0 : _d.hierarchy) == null ? void 0 : _e.join(" > ")) ?? ((_f = el == null ? void 0 : el.component) == null ? void 0 : _f.name) ?? "",
        source: src ? `${src.file}${src.line ? `:${src.line}` : ""}` : "",
        comment: a.comment,
        status: a.status,
        sentTo: (a.sentTo ?? []).join(", "),
        links: Object.values(filedLinks(a)),
        details: [...((_g = opts.describe) == null ? void 0 : _g.call(opts, a)) ?? [], ...detailLines(a.details)],
        created: a.createdAt,
        ...shot ? { shotFile: `screenshots/${String(n).padStart(3, "0")}-${hostOf(s.origin)}.${shot.ext}`, shot: { ...shot, dataUrl: a.screenshot.dataUrl } } : {}
      });
    }
  }
  return out;
}
function csvCell(v) {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
function toCsv(list) {
  const head = ["#", "Site", "Environment", "Page", "Page title", "Element", "Component", "Source", "Comment", "Status", "Sent to", "Links", "Details", "Created", "Screenshot"];
  const lines = [head, ...list.map((r) => [
    String(r.n),
    r.site,
    r.env,
    r.url,
    r.pageTitle,
    r.element,
    r.component,
    r.source,
    r.comment,
    r.status,
    r.sentTo,
    r.links.join(" "),
    r.details.join("; "),
    r.created,
    r.shotFile ?? ""
  ])];
  return `\uFEFF${lines.map((l) => l.map(csvCell).join(",")).join("\r\n")}\r
`;
}
function toMarkdown(list, when) {
  const out = [`# Comments`, "", `Exported ${when.toLocaleString()} \xB7 ${list.length} comment${list.length === 1 ? "" : "s"}`, ""];
  let site = "";
  for (const r of list) {
    if (r.site !== site) {
      site = r.site;
      out.push(`## ${r.site}${r.env ? ` (${r.env})` : ""}`, "");
    }
    out.push(`### ${r.n}. ${r.comment.split("\n")[0].slice(0, 80)}`, "");
    out.push(...r.comment.split("\n").map((l) => `> ${l}`), "");
    out.push(`- **Page:** [${r.pageTitle || r.url}](${r.url})`, `- **On:** ${r.element}`);
    if (r.component) out.push(`- **Component:** ${r.component}${r.source ? ` (\`${r.source}\`)` : ""}`);
    out.push(`- **Status:** ${r.status}${r.links.length ? ` \xB7 ${r.links.join(" ")}` : ""}`);
    for (const d of r.details) out.push(`- ${d}`);
    out.push(`- **Created:** ${r.created}`, "");
    if (r.shotFile) out.push(`![Screenshot of comment ${r.n}](${r.shotFile})`, "");
  }
  return out.join("\n");
}
function toJson(sites, list, when) {
  let i = 0;
  return JSON.stringify({
    format: "agentic-ui-export",
    version: 1,
    exportedAt: when.toISOString(),
    sites: sites.map((s) => ({
      origin: s.origin,
      ...s.env ? { env: s.env } : {},
      notes: s.notes.map((a) => {
        const file = list[i++].shotFile;
        const { screenshot, ...rest } = a;
        return { ...rest, ...screenshot ? { screenshot: { rect: screenshot.rect, ...file ? { file } : {} } } : {} };
      })
    }))
  }, null, 2);
}
var esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var safeUrl = (u) => /^https?:\/\//i.test(u) ? esc(u) : "#";
function toHtml(list, when) {
  let site = "";
  const body = [];
  for (const r of list) {
    if (r.site !== site) {
      site = r.site;
      body.push(`<h2>${esc(r.site)}${r.env ? ` <span class="env">${esc(r.env)}</span>` : ""}</h2>`);
    }
    body.push(`<article>
  <div class="num">${r.n}</div>
  <div class="body">
    <p class="comment" dir="auto">${esc(r.comment)}</p>
    <dl>
      <dt>Page</dt><dd><a href="${safeUrl(r.url)}">${esc(r.pageTitle || r.url)}</a> <span class="muted">${esc(r.url)}</span></dd>
      <dt>On</dt><dd>${esc(r.element)}</dd>
      ${r.component ? `<dt>Component</dt><dd>${esc(r.component)}${r.source ? ` <code>${esc(r.source)}</code>` : ""}</dd>` : ""}
      <dt>Status</dt><dd>${esc(r.status)}${r.links.map((l) => ` <a href="${safeUrl(l)}">${esc(l)}</a>`).join("")}</dd>
      ${r.details.map((d) => `<dt></dt><dd>${esc(d)}</dd>`).join("")}
      <dt>Created</dt><dd>${esc(new Date(r.created).toLocaleString())}</dd>
    </dl>
    ${r.shot ? `<img src="${r.shot.dataUrl}" alt="Screenshot of comment ${r.n}">` : ""}
  </div>
</article>`);
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Comments \xB7 ${esc(when.toLocaleDateString())}</title>
<style>
:root { color-scheme: light; --muted: #6e6e7a; --line: #e4e4ea; --accent: #6457f9; }
body { margin: 0 auto; max-width: 860px; padding: 32px 16px; font: 15px/1.5 system-ui, sans-serif; color: #111114; background: #fff; }
h1 { margin: 0 0 4px; } h2 { margin: 36px 0 12px; font-size: 18px; } .lead, .muted { color: var(--muted); }
.env { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; padding: 1px 7px; border-radius: 99px; background: #f5b83d; color: #1a1206; vertical-align: middle; }
article { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 12px; padding: 16px 0; border-top: 1px solid var(--line); break-inside: avoid; }
.num { width: 28px; height: 28px; border-radius: 14px 14px 14px 4px; background: var(--accent); color: #fff; display: grid; place-items: center; font: 700 12px ui-monospace, monospace; }
.comment { margin: 0 0 8px; font-size: 16px; white-space: pre-wrap; overflow-wrap: anywhere; }
dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 12px; margin: 0 0 10px; font-size: 13px; }
dt { color: var(--muted); } dd { margin: 0; overflow-wrap: anywhere; }
img { max-width: 100%; border: 1px solid var(--line); border-radius: 8px; }
a { color: var(--accent); }
</style>
</head>
<body>
<h1>Comments</h1>
<p class="lead">Exported ${esc(when.toLocaleString())} \xB7 ${list.length} comment${list.length === 1 ? "" : "s"}</p>
${body.join("\n")}
</body>
</html>
`;
}
function fileName(sites, ext, when) {
  const scope = sites.length === 1 ? hostOf(sites[0].origin) : "all-sites";
  return `comments-${scope}-${when.toISOString().slice(0, 10)}.${ext}`;
}
function buildTextExport(format, sites, when = /* @__PURE__ */ new Date(), opts = {}) {
  const list = rows(sites, opts);
  if (format === "html") return { name: fileName(sites, "html", when), type: "text/html", data: toHtml(list, when) };
  const [ext, type, text] = format === "csv" ? ["csv", "text/csv", toCsv(list)] : format === "md" ? ["md", "text/markdown", toMarkdown(list, when)] : ["json", "application/json", toJson(sites, list, when)];
  const shots = list.filter((r) => r.shot);
  if (shots.length === 0) return { name: fileName(sites, ext, when), type, data: text };
  const entries = [{ name: fileName(sites, ext, when), data: text }, ...shots.map((r) => ({ name: r.shotFile, data: r.shot.bytes }))];
  return { name: fileName(sites, "zip", when), type: "application/zip", data: zip(entries, when) };
}

// packages/export/src/pdf.ts
var PAGE = { width: 595.28, height: 841.89 };
var PDF_NOTES_KEY = "/AgenticUINotes";
var pdfString = (s) => `(${s.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, "_")})`;
function buildPdf(pages, attachment) {
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let size = 0;
  const push = (p) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    parts.push(b);
    size += b.length;
  };
  const obj = (id, ...body) => {
    offsets[id] = size;
    push(`${id} 0 obj
`);
    body.forEach(push);
    push("\nendobj\n");
  };
  const pageId = (i) => 3 + i * 3;
  const fileId = 3 + pages.length * 3;
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, attachment ? `<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [${pdfString(attachment.name)} ${fileId + 1} 0 R] >> >> >>` : "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] >>`);
  const w = PAGE.width.toFixed(2), hgt = PAGE.height.toFixed(2);
  pages.forEach((p, i) => {
    const id = pageId(i);
    obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${hgt}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    const content = `q ${w} 0 0 ${hgt} 0 0 cm /Im0 Do Q`;
    obj(id + 1, `<< /Length ${content.length} >>
stream
${content}
endstream`);
    obj(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>
stream
`,
      p.jpeg,
      "\nendstream"
    );
  });
  if (attachment) {
    const data = typeof attachment.data === "string" ? enc.encode(attachment.data) : attachment.data;
    obj(fileId, `<< /Type /EmbeddedFile /Subtype /${attachment.type.replace("/", "#2F")} ${PDF_NOTES_KEY} true /Length ${data.length} >>
stream
`, data, "\nendstream");
    obj(fileId + 1, `<< /Type /Filespec /F ${pdfString(attachment.name)} /UF ${pdfString(attachment.name)} /Desc (Notes for the Agentic UI toolbar's Import) /EF << /F ${fileId} 0 R >> >>`);
  }
  const count = fileId + (attachment ? 2 : 0);
  const xref = size;
  push(`xref
0 ${count}
0000000000 65535 f 
`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, "0")} 00000 n 
`);
  push(`trailer
<< /Size ${count} /Root 1 0 R >>
startxref
${xref}
%%EOF
`);
  return concat(parts);
}
var SCALE = 2;
var MARGIN = 40;
var FONT = 'system-ui, -apple-system, "Segoe UI", "Noto Sans", "Noto Sans Arabic", sans-serif';
var RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
var COLORS = { text: "#111114", muted: "#6e6e7a", line: "#e4e4ea", accent: "#6457f9" };
function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
function wrap(ctx, text, width) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      const next = line + word;
      if (ctx.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = word.trimStart();
      while (ctx.measureText(line).width > width) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > width) cut--;
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}
async function renderPdf(list, when, onPage, attachment) {
  const pages = [];
  const W = PAGE.width, H = PAGE.height, contentW = W - MARGIN * 2;
  let canvas, ctx;
  let y = 0;
  const finish = async () => {
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    ctx.fillText(String(pages.length + 1), W / 2, H - 20);
    const blob = await new Promise((r, j) => canvas.toBlob((b) => b ? r(b) : j(new Error("Couldn't draw the PDF page.")), "image/jpeg", 0.88));
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
    onPage == null ? void 0 : onPage(pages.length);
  };
  const newPage = async () => {
    if (canvas) await finish();
    canvas = document.createElement("canvas");
    canvas.width = Math.round(W * SCALE);
    canvas.height = Math.round(H * SCALE);
    ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "top";
    y = MARGIN;
  };
  const ensure = async (h) => {
    if (y + h > H - MARGIN) await newPage();
  };
  const text = async (s, size, color, opts = {}) => {
    const x = opts.x ?? MARGIN, width = opts.width ?? contentW, lh = size * 1.4;
    ctx.font = `${opts.weight ?? 400} ${size}px ${FONT}`;
    for (const line of wrap(ctx, s, width)) {
      await ensure(lh);
      ctx.font = `${opts.weight ?? 400} ${size}px ${FONT}`;
      ctx.fillStyle = color;
      const rtl = RTL.test(line);
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.textAlign = rtl ? "right" : "left";
      ctx.fillText(line, rtl ? x + width : x, y);
      y += lh;
    }
    y += opts.gap ?? 0;
  };
  await newPage();
  await text("Comments", 22, COLORS.text, { weight: 700, gap: 2 });
  await text(`Exported ${when.toLocaleString()} \xB7 ${list.length} comment${list.length === 1 ? "" : "s"}`, 10, COLORS.muted, { gap: 10 });
  let site = "";
  for (const r of list) {
    if (r.site !== site) {
      site = r.site;
      await ensure(40);
      y += 8;
      await text(`${r.site}${r.env ? ` \xB7 ${r.env}` : ""}`, 14, COLORS.text, { weight: 600, gap: 4 });
    }
    await ensure(60);
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(MARGIN, y);
    ctx.lineTo(W - MARGIN, y);
    ctx.stroke();
    y += 10;
    const top = y;
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.roundRect(MARGIN, top, 20, 20, [10, 10, 10, 3]);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `700 9px ${FONT}`;
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    ctx.fillText(String(r.n), MARGIN + 10, top + 6);
    const x = MARGIN + 30, width = contentW - 30;
    await text(r.comment, 12, COLORS.text, { x, width, weight: 500, gap: 4 });
    const meta = [
      `Page: ${r.pageTitle ? `${r.pageTitle} \u2014 ` : ""}${r.url}`,
      `On: ${r.element}`,
      ...r.component ? [`Component: ${r.component}${r.source ? ` (${r.source})` : ""}`] : [],
      `Status: ${r.status}${r.links.length ? ` \xB7 ${r.links.join(" ")}` : ""}`,
      ...r.details,
      `Created: ${new Date(r.created).toLocaleString()}`
    ];
    for (const m of meta) await text(m, 9, COLORS.muted, { x, width });
    if (r.shot) {
      const img = await loadImage(r.shot.dataUrl);
      if (img) {
        const scale = Math.min(width / img.width, 300 / img.height, 1);
        const iw = img.width * scale, ih = img.height * scale;
        y += 6;
        await ensure(ih);
        ctx.drawImage(img, x, y, iw, ih);
        ctx.strokeStyle = COLORS.line;
        ctx.strokeRect(x, y, iw, ih);
        y += ih;
      }
    }
    y += 12;
  }
  await finish();
  return buildPdf(pages, attachment);
}

// packages/export/src/read.ts
var MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };
async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (v.getUint32(i, true) === 101010256) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("This isn't a ZIP file.");
  const count = v.getUint16(end + 10, true);
  let at = v.getUint32(end + 16, true);
  const out = /* @__PURE__ */ new Map();
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (v.getUint32(at, true) !== 33639248) throw new Error("The ZIP file is damaged.");
    const method = v.getUint16(at + 10, true);
    const size = v.getUint32(at + 20, true);
    const nameLen = v.getUint16(at + 28, true);
    const extraLen = v.getUint16(at + 30, true);
    const commentLen = v.getUint16(at + 32, true);
    const local = v.getUint32(at + 42, true);
    const name = dec.decode(bytes.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + size);
    if (method === 0) out.set(name, raw);
    else if (method === 8 && typeof DecompressionStream === "function") {
      const stream = new Blob([new Uint8Array(raw)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      out.set(name, new Uint8Array(await new Response(stream).arrayBuffer()));
    }
  }
  return out;
}
function dataUrl(bytes, type) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return `data:${type};base64,${btoa(bin)}`;
}
var isPdf = (b) => b.length > 5 && new TextDecoder().decode(b.subarray(0, 5)) === "%PDF-";
function pdfNotes(b) {
  var _a;
  const text = new TextDecoder("latin1").decode(b);
  const key = text.indexOf(`${PDF_NOTES_KEY} true`);
  if (key < 0) return null;
  const dict = text.slice(text.lastIndexOf("<<", key), text.indexOf(">>", key) + 2);
  const length = Number((_a = /\/Length (\d+)/.exec(dict)) == null ? void 0 : _a[1]);
  const start = /stream\r?\n/.exec(text.slice(text.indexOf(">>", key)));
  if (!length || !start) return null;
  const from = text.indexOf(">>", key) + start.index + start[0].length;
  return b.subarray(from, from + length);
}
var isZip = (b) => b.length > 4 && b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4;
async function readExport(data, name = "notes.json", now = /* @__PURE__ */ new Date()) {
  var _a, _b, _c;
  let text;
  let files = /* @__PURE__ */ new Map();
  if (typeof data !== "string" && isPdf(data)) {
    const inside = pdfNotes(data);
    if (!inside) throw new Error("This PDF has no notes inside it: it was made before PDFs could be imported. Ask for a new PDF, or the JSON download.");
    return readExport(inside, name, now);
  }
  if (typeof data !== "string" && isZip(data)) {
    files = await unzip(data);
    const json = [...files.keys()].find((k) => k.toLowerCase().endsWith(".json"));
    if (!json) throw new Error("The ZIP file has no notes in it: export the notes as JSON.");
    text = new TextDecoder().decode(files.get(json));
  } else {
    text = typeof data === "string" ? data : new TextDecoder().decode(data);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This isn't a notes file: import the PDF or JSON download (or the ZIP that comes with screenshots).");
  }
  const at = now.toISOString();
  const imported = (env) => ({ file: name, at, ...env ? { env } : {} });
  const notes = [];
  let exportedAt;
  const p = parsed;
  if (p && typeof p === "object" && p.format === "agentic-ui-export" && Array.isArray(p.sites)) {
    if (typeof p.exportedAt === "string") exportedAt = p.exportedAt;
    for (const s of p.sites) {
      const env = typeof (s == null ? void 0 : s.env) === "string" ? s.env : void 0;
      for (const raw of notesFromJson(JSON.stringify((s == null ? void 0 : s.notes) ?? []))) {
        const shot = raw.screenshot;
        const { screenshot: _drop, ...rest } = raw;
        const bytes = (shot == null ? void 0 : shot.file) ? files.get(shot.file) : void 0;
        const type = MIME[((_b = (_a = shot == null ? void 0 : shot.file) == null ? void 0 : _a.split(".").pop()) == null ? void 0 : _b.toLowerCase()) ?? ""];
        const screenshot = (shot == null ? void 0 : shot.dataUrl) && shot.rect ? { dataUrl: shot.dataUrl, rect: shot.rect } : bytes && type && (shot == null ? void 0 : shot.rect) ? { dataUrl: dataUrl(bytes, type), rect: shot.rect } : void 0;
        notes.push({ ...rest, ...screenshot ? { screenshot } : {}, extensions: { ...rest.extensions, imported: imported(env) } });
      }
    }
  } else {
    for (const a of notesFromJson(text)) notes.push({ ...a, extensions: { ...a.extensions, imported: imported((_c = a.build) == null ? void 0 : _c.env) } });
  }
  if (!notes.length) throw new Error("There are no notes in this file.");
  const origins = [...new Set(notes.map((a) => {
    try {
      return new URL(a.page.url).origin;
    } catch {
      return "";
    }
  }).filter(Boolean))];
  return { notes, origins, ...exportedAt ? { exportedAt } : {} };
}

// packages/export/src/index.ts
var FORMAT_LABELS = {
  pdf: "PDF",
  csv: "Spreadsheet",
  html: "Web page",
  md: "Markdown",
  json: "JSON"
};
async function buildExport(format, sites, opts = {}) {
  const when = opts.when ?? /* @__PURE__ */ new Date();
  if (format !== "pdf") return buildTextExport(format, sites, when, opts);
  const data = await renderPdf(rows(sites, opts), when, opts.onPage, notesAttachment(sites, when, opts));
  return { name: fileName(sites, "pdf", when), type: "application/pdf", data };
}
function notesAttachment(sites, when, opts = {}) {
  const file = buildTextExport("json", sites, when, opts);
  return { name: file.name, type: file.type, data: file.data };
}
function download(file) {
  const part = typeof file.data === "string" ? file.data : new Uint8Array(file.data);
  const url = URL.createObjectURL(new Blob([part], { type: file.type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function siteOf(notes, origin, env) {
  return [{ origin, ...env ? { env } : {}, notes: [...notes] }];
}
export {
  FORMAT_LABELS,
  PAGE,
  PDF_NOTES_KEY,
  buildExport,
  buildPdf,
  buildTextExport,
  concat,
  crc32,
  csvCell,
  decodeDataUrl,
  describeTarget,
  download,
  fileName,
  notesAttachment,
  readExport,
  renderPdf,
  rows,
  siteOf,
  toCsv,
  toHtml,
  toJson,
  toMarkdown,
  unzip,
  zip
};
