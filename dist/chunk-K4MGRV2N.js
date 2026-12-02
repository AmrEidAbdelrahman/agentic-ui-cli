// packages/replay/src/index.ts
var RRWEB_VERSION = "2.2.0";
function replayMarkers(steps, events) {
  return [
    ...steps.filter((a) => a.flow).map((a) => ({ t: a.flow.t, kind: "step", label: `${a.flow.step}: ${a.comment.replace(/\s+/g, " ").slice(0, 200)}` })),
    ...events.map((e) => ({ t: e.t, kind: e.kind, label: `${e.message.slice(0, 200)}${e.count > 1 ? ` \xD7${e.count}` : ""}` }))
  ].sort((a, b) => a.t - b.t);
}
var escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var scriptJson = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
function replayPage(flow, title, data, playerJs) {
  const js = playerJs.replace(/<\/(script)/gi, "<\\/$1");
  const heading = title.trim() || `Flow on ${flow.page.title || flow.page.url}`;
  const when = new Date(flow.startedAt).toISOString().replace("T", " ").slice(0, 16);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(heading)} \xB7 replay</title>
<style>
:root { color-scheme: light dark; --bg: #f6f6f8; --fg: #1d1d22; --muted: #66666f; }
@media (prefers-color-scheme: dark) { :root { --bg: #16161a; --fg: #f3f3f6; --muted: #9b9ba8; } }
body { margin: 0; background: var(--bg); color: var(--fg); font: 14px/1.5 system-ui, -apple-system, sans-serif; }
main { max-width: 1100px; margin: 0 auto; padding: 24px 16px 48px; display: grid; gap: 16px; }
h1 { font-size: 20px; margin: 0; }
p { margin: 4px 0 0; color: var(--muted); overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
<header>
<h1>${escHtml(heading)}</h1>
<p>Replay of ${escHtml(flow.page.url)}, recorded ${escHtml(when)} UTC${flow.durationMs !== void 0 ? `, ${Math.round(flow.durationMs / 1e3)} s` : ""}. The page is rebuilt from what was recorded: typed values are masked, and images load from the site, so some may be missing.</p>
</header>
<div id="replay"></div>
</main>
<script type="application/json" id="replay-data">${scriptJson(data)}</script>
<script>${js}</script>
<script>AgenticUiReplay.mount(document.getElementById('replay'), JSON.parse(document.getElementById('replay-data').textContent));</script>
</body>
</html>
`;
  return new Blob([html], { type: "text/html" });
}

export {
  RRWEB_VERSION,
  replayMarkers,
  replayPage
};
