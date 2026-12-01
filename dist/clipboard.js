// packages/handler-clipboard/src/index.ts
var DEFAULT_PREAMBLE = "Fix these UI issues, noted on the running app. File locations come from a dev build; if one has moved, search for the element details instead.";
function formatForClipboard(batch, ctx, options = {}) {
  const preamble = options.preamble === void 0 ? DEFAULT_PREAMBLE : options.preamble;
  const parts = [preamble ? `${preamble}
` : "", ctx.toMarkdown(batch)];
  if (options.includeJson) parts.push(`
\`\`\`json
${JSON.stringify(batch, null, 2)}
\`\`\`
`);
  return parts.join("\n").replace(/^\n+/, "");
}
async function writeText(text) {
  var _a;
  if (typeof navigator !== "undefined" && typeof ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
    }
  }
  if (!legacyCopy(text)) throw new Error("the browser blocked clipboard access");
}
function legacyCopy(text) {
  var _a;
  if (typeof document === "undefined" || !document.body) return false;
  const previous = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.setAttribute("data-agentic-ui-ignore", "");
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.append(area);
  area.focus({ preventScroll: true });
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  (_a = previous == null ? void 0 : previous.focus) == null ? void 0 : _a.call(previous);
  return ok;
}
function canCopy() {
  var _a;
  if (typeof navigator !== "undefined" && typeof ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) === "function") return true;
  return typeof document !== "undefined" && typeof document.execCommand === "function";
}
function clipboard(options = {}) {
  return {
    name: "clipboard",
    label: options.label ?? "Copy",
    schemaVersions: [1],
    twoWay: false,
    available: async () => canCopy(),
    async send(batch, ctx) {
      try {
        await writeText(formatForClipboard(batch, ctx, options));
        return { ok: true, message: `Copied ${batch.length} note${batch.length === 1 ? "" : "s"}. Paste them into your agent.` };
      } catch (err) {
        return { ok: false, message: `Couldn't copy: ${err instanceof Error ? err.message : String(err)}.` };
      }
    }
  };
}
export {
  DEFAULT_PREAMBLE,
  clipboard,
  formatForClipboard
};
