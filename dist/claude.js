// packages/handler-mcp/src/index.ts
var MAX_REQUEST_BYTES = 45e5;
function chunkBySize(batch, maxBytes = MAX_REQUEST_BYTES) {
  const chunks = [];
  let current = [];
  let size = 20;
  for (const a of batch) {
    const n = JSON.stringify(a).length + 1;
    if (current.length > 0 && size + n > maxBytes) {
      chunks.push(current);
      current = [];
      size = 20;
    }
    current.push(a);
    size += n;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}
function statusStream(getUrl) {
  return eventStream(getUrl, "status");
}
function eventStream(getUrl, event, onOpen) {
  const listeners = /* @__PURE__ */ new Set();
  let source = null;
  let connecting = false;
  let retryTimer;
  let backoff = 2e3;
  const retry = () => {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, backoff);
    backoff = Math.min(backoff * 2, 3e4);
  };
  async function connect() {
    if (source || connecting || listeners.size === 0 || typeof EventSource === "undefined") return;
    connecting = true;
    let url;
    try {
      url = await getUrl();
    } catch {
      connecting = false;
      retry();
      return;
    }
    connecting = false;
    if (source || listeners.size === 0) return;
    const es = new EventSource(url);
    source = es;
    es.onopen = () => {
      backoff = 2e3;
      onOpen == null ? void 0 : onOpen();
    };
    es.addEventListener(event, (e) => {
      let data;
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      for (const fn of listeners) fn(data);
    });
    es.onerror = () => {
      if (es.readyState === EventSource.OPEN) return;
      es.close();
      source = null;
      retry();
    };
  }
  return {
    subscribe(cb) {
      listeners.add(cb);
      void connect();
      return () => {
        listeners.delete(cb);
        if (listeners.size === 0) {
          clearTimeout(retryTimer);
          source == null ? void 0 : source.close();
          source = null;
        }
      };
    }
  };
}
var NOT_RUNNING = "Couldn't reach the bridge. Start Claude Code in this project with the agentic-ui plugin (or the bridge from npm); it starts the bridge.";
function mcp(config, options = {}) {
  const base = `http://${config.host ?? "127.0.0.1"}:${config.port}`;
  async function request(path, init = {}, timeoutMs = 5e3) {
    const res = await fetch(`${base}${path}`, {
      method: init.method ?? "GET",
      headers: { "x-agentic-ui-token": config.token, ...init.body !== void 0 ? { "content-type": "application/json" } : {} },
      ...init.body !== void 0 ? { body: JSON.stringify(init.body) } : {},
      signal: AbortSignal.timeout(timeoutMs)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? `bridge returned HTTP ${res.status}`);
    return data;
  }
  const stream = options.events === false ? null : statusStream(options.events ?? (() => `${base}/events?token=${encodeURIComponent(config.token)}`));
  let session = null;
  let strict = false;
  let agent = "Claude Code";
  const handler = {
    name: "mcp",
    label: options.label ?? "Send to Claude Code",
    schemaVersions: [1],
    twoWay: true,
    async available() {
      try {
        await request("/health", {}, 1500);
        return true;
      } catch {
        return false;
      }
    },
    async send(batch, _ctx) {
      try {
        let accepted = 0;
        for (const chunk of chunkBySize(batch)) {
          accepted += (await request("/annotations", { method: "POST", body: { annotations: chunk, ...session ? { session, ...strict ? { strict: true } : {} } : {} } }, 15e3)).accepted;
        }
        const n = batch.length;
        const already = n - accepted;
        return {
          ok: true,
          message: `Sent ${n} note${n === 1 ? "" : "s"} to ${session ? strict ? `your paired ${agent} session` : `the ${agent} session you picked` : agent}${already > 0 ? ` (${already} already there)` : ""}. If it doesn't start on ${n === 1 ? "it" : "them"}, ask it to fix the pending UI notes.`
        };
      } catch (err) {
        if (/session this page paired with has ended/.test(err.message)) {
          return { ok: false, message: `The ${agent} session you paired with has ended. Pair again from the session you're using.` };
        }
        return { ok: false, message: err instanceof TypeError ? NOT_RUNNING : `Bridge error: ${err.message}` };
      }
    },
    onUpdate(cb) {
      return stream ? stream.subscribe(cb) : () => {
      };
    },
    async sync(ids) {
      const out = [];
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50).map(encodeURIComponent).join(",");
        out.push(...(await request(`/annotations?ids=${chunk}`)).updates);
      }
      return out;
    },
    async answer(id, answer) {
      await request(`/annotations/${encodeURIComponent(id)}/answer`, { method: "POST", body: answer });
    },
    async followUp(id, text) {
      return (await request(`/annotations/${encodeURIComponent(id)}/followups`, { method: "POST", body: { text } })).update;
    },
    async sessions() {
      const feed = await request("/feed", {}, 2e3);
      return { project: feed.project, sessions: feed.sessions };
    },
    setAgent(name) {
      agent = name;
      if (!options.label) handler.label = `Send to ${name}`;
    },
    setSession(id, only = false) {
      session = id;
      strict = !!id && only;
    },
    async resolveServerFrames(frames) {
      try {
        const { locations } = await request("/resolve-frames", { method: "POST", body: { frames } }, 3e3);
        return locations;
      } catch {
        return frames.map(() => null);
      }
    }
  };
  if (!stream) delete handler.onUpdate;
  return handler;
}
function mcpFromEnv(value, options = {}) {
  const m = value == null ? void 0 : value.trim().match(/^(\d{1,5}):([A-Za-z0-9_-]{16,})$/);
  if (!m) return null;
  return mcp({ port: Number(m[1]), token: m[2] }, options);
}
async function pairBridge(code) {
  const m = code.trim().match(/^(\d{2,5})-(\d{6})$/);
  if (!m) throw new Error('The code looks like 47101-123456: get one from your coding agent (/agentic-ui-pair in Claude Code, or ask another agent to "pair the toolbar").');
  const port = Number(m[1]);
  let res;
  try {
    res = await fetch(`http://127.0.0.1:${port}/pair/complete`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: m[0] }),
      signal: AbortSignal.timeout(5e3)
    });
  } catch {
    throw new Error(`Nothing answered on port ${port}. Is your coding agent still running in the project?`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(res.status === 401 ? "That code is wrong." : res.status === 410 ? "That code has expired or was used: get a new one." : data.error ?? `The bridge answered HTTP ${res.status}.`);
  }
  return { port, token: data.token, project: data.project ?? "", ...data.session ? { session: data.session } : {} };
}
export {
  MAX_REQUEST_BYTES,
  chunkBySize,
  eventStream,
  mcp,
  mcpFromEnv,
  pairBridge,
  statusStream
};
